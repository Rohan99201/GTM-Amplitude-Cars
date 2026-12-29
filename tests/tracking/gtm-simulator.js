/**
 * A small stand-in for gtm.js that runs the exported container in a test browser.
 * It covers the parts of GTM this container uses: dataLayer merging (Google's own
 * data-layer-helper), variables, triggers, priorities, Custom HTML and the official
 * Amplitude template's sandboxed code. It is a test tool, not a GTM replacement.
 */
(function () {
  var container = window.__GTM_CONTAINER__.containerVersion;
  var log = (window.__gtmLog = []);
  var model = {};
  var once = {};

  function get(path) {
    return path.split(".").reduce(function (o, k) { return o === undefined || o === null ? undefined : o[k]; }, model);
  }
  var param = function (item, key) { return (item.parameter || []).find(function (p) { return p.key === key; }); };

  function resolveVariable(name, event) {
    if (name === "_event") return event;
    var v = container.variable.find(function (x) { return x.name === name; });
    if (!v) throw new Error("Unknown variable " + name);
    if (v.type === "c") return resolve(param(v, "value").value, event);
    if (v.type === "v") return get(param(v, "name").value);
    if (v.type === "k") {
      var m = document.cookie.match(new RegExp("(?:^|; )" + param(v, "name").value + "=([^;]*)"));
      return m ? m[1] : undefined;
    }
    if (v.type === "jsm") return resolveScript(param(v, "javascript").value, event, function (code) { return (0, eval)("(" + code + ")")(); });
    throw new Error("Variable type not simulated: " + v.type);
  }

  // Variables inside code become live values, as they do in GTM.
  function resolveScript(code, event, run) {
    window.__macro = function (name) { return resolveVariable(name, event); };
    return run(code.replace(/\{\{([^}]+)\}\}/g, function (_, n) { return "window.__macro(" + JSON.stringify(n) + ")"; }));
  }

  // A field holding exactly one variable keeps its type. Anything else becomes text.
  function resolve(text, event) {
    var single = /^\{\{([^}]+)\}\}$/.exec(text);
    if (single) return resolveVariable(single[1], event);
    return text.replace(/\{\{([^}]+)\}\}/g, function (_, n) { return String(resolveVariable(n, event)); });
  }

  function readParams(list, event) {
    var out = {};
    (list || []).forEach(function (p) {
      if (p.type === "TEMPLATE") out[p.key] = resolve(p.value, event);
      else if (p.type === "BOOLEAN") out[p.key] = p.value === "true";
      else if (p.type === "INTEGER") out[p.key] = Number(p.value);
      else if (p.type === "LIST") out[p.key] = p.list.map(function (row) { return readParams(row.map, event); });
    });
    return out;
  }

  function matches(cond, event) {
    var a = String(resolve(cond.parameter[0].value, event));
    var b = String(resolve(cond.parameter[1].value, event));
    if (cond.type === "EQUALS") return a === b;
    if (cond.type === "MATCH_REGEX") return new RegExp(b).test(a);
    throw new Error("Condition not simulated: " + cond.type);
  }

  function triggered(id, event) {
    if (id === "2147479573") return event === "gtm.init";
    if (id === "2147479553") return event === "gtm.js";
    var t = container.trigger.find(function (x) { return x.triggerId === id; });
    return t.customEventFilter.concat(t.filter || []).every(function (c) { return matches(c, event); });
  }

  // ---- Sandboxed JavaScript APIs used by the Amplitude template
  var scripts = {};
  var copy = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  var sandboxObject = {
    keys: Object.keys, values: Object.values, entries: Object.entries,
    freeze: Object.freeze, delete: function (o, k) { delete o[k]; },
  };
  var apis = {
    copyFromWindow: function (k) { return window[k]; },
    getType: function (v) { return v === null ? "null" : Array.isArray(v) ? "array" : typeof v; },
    Object: sandboxObject,
    JSON: { parse: JSON.parse, stringify: JSON.stringify },
    logToConsole: function () { log.push({ console: [].slice.call(arguments).join(" ") }); },
    makeNumber: function (v) { return v === undefined || v === null ? undefined : Number(v); },
    makeString: function (v) { return String(v); },
    makeTableMap: function (rows, k, v) {
      return rows && rows.length ? rows.reduce(function (o, r) { o[r[k]] = r[v]; return o; }, {}) : null;
    },
    injectScript: function (url, ok, fail, token) {
      var key = token || url;
      if (scripts[key]) return scripts[key].done ? ok() : scripts[key].wait.push(ok);
      var state = (scripts[key] = { done: false, wait: [ok] });
      var s = document.createElement("script");
      s.src = url;
      s.onload = function () { state.done = true; state.wait.forEach(function (f) { f(); }); };
      s.onerror = fail;
      document.head.appendChild(s);
    },
  };

  function templateCode(type) {
    var id = type.split("_").pop();
    var t = container.customTemplate.find(function (x) { return x.templateId === id; });
    return t.templateData.split("___SANDBOXED_JS_FOR_WEB_TEMPLATE___")[1].split(/\n___[A-Z_]+___/)[0];
  }

  function fire(tag, event) {
    var data = readParams(tag.parameter, event);
    var entry = { tag: tag.name, event: event, name: get("event_name"), status: "running" };
    log.push(entry);
    if (tag.type === "html") {
      var js = /<script>([\s\S]*)<\/script>/.exec(tag.parameter.find(function (p) { return p.key === "html"; }).value)[1];
      resolveScript(js, event, function (code) { new Function(code)(); });
      entry.status = "ok";
      return;
    }
    data = Object.assign(copy(data), {
      gtmOnSuccess: function () { entry.status = "ok"; },
      gtmOnFailure: function () { entry.status = "failed"; },
    });
    new Function("require", "data", templateCode(tag.type))(function (n) {
      if (!apis[n]) throw new Error("API not simulated: " + n);
      return apis[n];
    }, data);
  }

  function run(event) {
    container.tag
      .filter(function (t) { return !t.paused && !(t.tagFiringOption === "ONCE_PER_LOAD" && once[t.tagId]) && t.firingTriggerId.some(function (id) { return triggered(id, event); }); })
      .sort(function (a, b) { return Number((b.priority || {}).value || 0) - Number((a.priority || {}).value || 0); })
      .forEach(function (t) { once[t.tagId] = true; fire(t, event); });
  }

  new DataLayerHelper(window.dataLayer, function (state, message) {
    model = state;
    if (!message || !message.event) return;
    if (message.event === "gtm.js") run("gtm.init");
    run(message.event);
  }, true);
})();
