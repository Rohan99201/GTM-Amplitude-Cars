/**
 * Walks through the whole store in a real browser with the exported GTM container
 * and Amplitude's published GTM wrapper, then checks what would reach Amplitude.
 * Nothing leaves your machine: every Amplitude and Google request is answered here.
 *
 *   cd tests/tracking && npm install && npx playwright install chromium && npm test
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const PORT = 3456;
const BASE = `http://localhost:${PORT}`;
const GTM_ID = "GTM-SIMULATE";
const read = (p) => readFileSync(path.join(here, p), "utf8");
const npm = (p) => read(`node_modules/${p}`);

let container = readFileSync(path.join(root, "gtm/kerbline-gtm-container.json"), "utf8");
container = container.replace('"YOUR_AMPLITUDE_API_KEY"', '"0123456789abcdef0123456789abcdef"').replace('"YOUR_DEPLOYMENT_KEY"', '"client-test"');
const gtmJs = `window.__GTM_CONTAINER__=${container};\n${npm("data-layer-helper/dist/data-layer-helper.js")}\n${read("gtm-simulator.js")}`;

// ---- Start the site
const env = { ...process.env, NEXT_PUBLIC_GTM_ID: GTM_ID };
const next = path.join(root, "node_modules/next/dist/bin/next");
if (!process.env.SKIP_BUILD) {
  const built = spawnSync(process.execPath, [next, "build"], { cwd: root, env, stdio: "inherit" });
  if (built.status !== 0) process.exit(1);
}
const server = spawn(process.execPath, [next, process.env.DEV ? "dev" : "start", "-p", String(PORT)], { cwd: root, env, stdio: "ignore" });
for (let i = 0; i < 60; i++) {
  if (await fetch(BASE).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}

// ---- Browser with every outside request answered locally
const events = [];
const replays = [];
const outside = new Set();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

await context.route((url) => !url.href.startsWith(BASE), async (route) => {
  const req = route.request();
  const url = req.url();
  const js = (body) => route.fulfill({ contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body });
  const json = (o) => route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(o) });
  outside.add(new URL(url).origin + new URL(url).pathname);
  if (req.method() === "OPTIONS") return json({});
  if (url.includes("googletagmanager.com/gtm.js")) return js(gtmJs);
  if (url.includes("analytics-browser-gtm-wrapper")) return js(npm("@amplitude/gtm-snippet/lib/scripts/analytics-browser-gtm-wrapper.min.js"));
  if (url.includes("libs/analytics-browser-gtm-")) return js(npm("@amplitude/analytics-browser/lib/scripts/amplitude-gtm-min.js"));
  if (url.includes("experiment-js-client")) return js(npm("@amplitude/experiment-js-client/dist/experiment-browser.min.js"));
  if (url.includes("lab.amplitude.com")) return json({ "pdp-add-to-cart": { key: "treatment", value: "treatment", metadata: { experimentKey: "exp-1" } } });
  if (url.includes("sr-client-cfg")) return json({ configs: { sessionReplay: { sr_sampling_config: { sample_rate: 1, capture_enabled: true } } } });
  if (url.includes("api-sr.")) { replays.push(req.postData()?.length ?? 1); return json({ code: 200 }); }
  if (url.includes("httpapi") || url.includes("/batch")) {
    const body = JSON.parse(req.postData() ?? "{}");
    events.push(...(body.events ?? []));
    return json({ code: 200, events_ingested: body.events?.length ?? 0, payload_size_bytes: 1, server_upload_time: Date.now() });
  }
  return route.fulfill({ status: 204, body: "" });
});

// ---- Helpers
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
};
const settle = (ms = 1800) => page.waitForTimeout(ms);
const named = (n) => events.filter((e) => e.event_type === n);
const last = (n) => named(n).at(-1);
const sum = (list) => Math.round(list.reduce((a, b) => a + b, 0) * 100) / 100;
const click = (role, name) => page.getByRole(role, { name, exact: typeof name === "string" }).first().click();

try {
  // Home, consent, car
  await page.goto(`${BASE}/?utm_source=google&utm_medium=cpc&utm_campaign=brake_week`);
  await click("button", "Allow analytics");
  await page.getByLabel("Make").selectOption("Nissan");
  await page.getByLabel("Model").selectOption({ label: "Patrol" });
  await page.getByLabel("Year").selectOption("2021");
  await click("button", "Find parts that fit");
  await settle();
  check("Attribution is captured from UTM parameters", events.some((e) => e.event_type === "$identify" && e.user_properties?.$set?.utm_campaign === "brake_week"));
  check("Vehicle is saved as user properties", events.some((e) => e.user_properties?.$set?.vehicle_model === "Patrol" && e.user_properties.$set.vehicle_year === 2021));

  // List, search, filter, product
  await page.locator(".promo").getByRole("link").click();
  await page.waitForURL("**/products?category=engine-service");
  await page.getByRole("searchbox").fill("brake");
  await click("button", "Search");
  await page.getByLabel("In stock").click();
  await page.waitForURL("**stock=1**");
  await page.getByLabel("Sort by").selectOption("price-high");
  await page.getByRole("link", { name: /Ceramic front brake pads/ }).click();
  await page.waitForURL("**/products/ceramic-front-brake-pads");
  await page.getByTestId("add-to-cart").waitFor();
  await settle(2500);
  check("Product Viewed carries product properties", last("Product Viewed")?.event_properties.product_id === "KB-1001" && last("Product Viewed").event_properties.fit_status === "fits", JSON.stringify(last("Product Viewed")?.event_properties));
  check("Product Viewed is sent once", named("Product Viewed").length === 1, named("Product Viewed").length);
  check("Experiment treatment changes the button", (await page.getByTestId("add-to-cart").innerText()) === "Add to my order", await page.getByTestId("add-to-cart").innerText());
  check("Experiment exposure is sent", named("$exposure").length > 0);
  await page.getByLabel("Quantity").selectOption("2");
  await page.getByTestId("add-to-cart").click();
  await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /fitting guide/ }).click()]);
  for (const slug of ["5w-30-synthetic-engine-oil", "dot-4-brake-fluid"]) {
    await page.goto(`${BASE}/products/${slug}`);
    await page.getByTestId("add-to-cart").click();
    await settle(400);
  }

  // Cart
  await page.goto(`${BASE}/cart`);
  await page.getByText("Go to checkout").waitFor();
  await settle();
  check("Cart Viewed has 3 products", last("Cart Viewed")?.event_properties.products?.length === 3);
  await page.getByLabel("Promo code").fill("winter5");
  await click("button", "Apply");
  await page.getByLabel("Promo code").fill("service10");
  await click("button", "Apply");
  await page.getByRole("button", { name: "Remove DOT 4 brake fluid, 1 litre" }).click();
  await click("button", "Go to checkout");
  await page.waitForURL("**/checkout");
  await settle();
  check("Promo codes report both outcomes", named("Promo Code Rejected")[0]?.event_properties.reason === "expired" && named("Promo Code Applied").length === 1);
  check("Checkout Started has only the 2 products left (no leftovers from the longer cart)", last("Checkout Started")?.event_properties.products?.length === 2, JSON.stringify(last("Checkout Started")?.event_properties.products));

  // Sign in as a workshop part way through, as a returning trade customer
  await page.goto(`${BASE}/account`);
  await page.getByLabel("Name", { exact: true }).fill("Test Driver");
  await page.getByLabel("Email").fill("driver@example.com");
  await page.getByLabel("Workshop", { exact: true }).check();
  await page.getByLabel("Workshop name").fill("Creek Road Garage");
  await page.locator("form#sign-in button[type=submit]").click();
  const userId = await page.getByTestId("user-id").innerText();
  await settle();
  check("Signed In is sent with the user ID", last("Signed In")?.user_id === userId, last("Signed In")?.user_id);
  check("Workshop group is set", events.some((e) => e.groups?.workshop === "creek-road-garage"));
  check("Workshop group properties are set", events.some((e) => e.event_type === "$groupidentify" && e.group_properties?.$set?.plan === "trade"));

  // Checkout
  await page.goto(`${BASE}/checkout`);
  await page.getByLabel("Phone").fill("0500000000");
  await page.getByLabel("Street and building").fill("12 Example Street");
  await page.getByLabel("City or area").fill("Al Quoz");
  await page.getByLabel("Emirate").selectOption("Dubai");
  await click("button", "Continue to delivery");
  await page.waitForURL("**/checkout/shipping");
  await page.getByLabel(/Express delivery/).check();
  await click("button", "Continue to payment");
  await page.waitForURL("**/checkout/payment");
  await click("button", "4000 0000 0000 0002");
  await page.locator("form#checkout-payment button[type=submit]").click();
  await page.getByText("Your bank declined this card").waitFor();
  await click("button", "4242 4242 4242 4242");
  await page.locator("form#checkout-payment button[type=submit]").click();
  await page.waitForURL("**/order-confirmation?id=*");
  await settle();
  const order = last("Order Completed")?.event_properties ?? {};
  const purchases = named("revenue_amount").filter((e) => e.event_properties.$revenueType === "purchase");
  check("Payment Failed is sent with a reason", last("Payment Failed")?.event_properties.reason === "card_declined");
  check("Order Completed is sent once with 2 products", named("Order Completed").length === 1 && order.products?.length === 2);
  check("Revenue events add up to the order", purchases.length === 2 && sum(purchases.map((e) => e.event_properties.$revenue)) === order.merchandise_value, `${sum(purchases.map((e) => e.event_properties.$revenue))} vs ${order.merchandise_value}`);
  check("Order total is items plus delivery", order.order_total === sum([order.merchandise_value, order.shipping_cost]), JSON.stringify(order));
  check("Lifetime properties increase", events.some((e) => e.user_properties?.$add?.lifetime_orders === 1 && e.user_properties.$add.lifetime_value === order.merchandise_value));
  await page.reload();
  await settle();
  check("Refreshing the confirmation page does not count the order again", named("Order Completed").length === 1 && named("revenue_amount").length === 2);

  // Return one item after delivery
  await click("link", "View or cancel order");
  await click("button", "Mark as shipped");
  await click("button", "Mark as delivered");
  await click("button", "Return items");
  await page.getByLabel("Ceramic front brake pads").selectOption("1");
  await page.getByLabel("Reason").selectOption("Does not fit my car");
  await page.locator("form#refund-order button[type=submit]").click();
  await settle();
  const refund = last("Order Refunded")?.event_properties ?? {};
  check("Partial refund is tracked", refund.refund_type === "partial" && refund.refund_amount === 256.5, JSON.stringify(refund));
  check("Refund sends negative revenue", last("revenue_amount")?.event_properties.$price === -256.5 && last("revenue_amount").event_properties.$revenueType === "refund");
  check("Lifetime value goes down by the refund", events.some((e) => e.user_properties?.$add?.lifetime_value === -256.5));
  check("Order shows as partly refunded", (await page.getByTestId("order-status").innerText()) === "Partly refunded");

  // Second order, cancelled before dispatch
  await page.goto(`${BASE}/products/front-and-rear-dash-camera`);
  await page.getByTestId("add-to-cart").click();
  await click("link", "View cart");
  await click("button", "Go to checkout");
  await click("button", "Continue to delivery");
  await page.getByLabel(/Standard delivery/).check();
  await click("button", "Continue to payment");
  await click("button", "4242 4242 4242 4242");
  await page.locator("form#checkout-payment button[type=submit]").click();
  await click("link", "View or cancel order");
  await click("button", "Cancel order");
  await page.getByLabel("Reason").selectOption("Ordered by mistake");
  await page.locator("form#cancel-order button[type=submit]").click();
  await settle();
  const cancelled = last("Order Cancelled")?.event_properties ?? {};
  check("Cancellation is tracked with a full refund", cancelled.refund_type === "full" && cancelled.refund_amount === 540, JSON.stringify(cancelled));
  const revenueTotal = sum(named("revenue_amount").map((e) => e.event_properties.$price * e.event_properties.$quantity));
  check("Net revenue after the refund and cancellation is right", revenueTotal === sum([order.merchandise_value, -256.5]), revenueTotal);

  // Test lab
  await page.goto(`${BASE}/test-lab`);
  await page.locator("#rage-target").click({ clickCount: 5, delay: 60 });
  await page.locator("#dead-target").click();
  await page.waitForTimeout(3500);
  await click("button", "Make a request fail");
  await page.locator("#test-form input").pressSequentially("hello");
  await page.locator("#test-form button").click();
  await click("button", "Update properties");
  await settle(1200);
  const ops = events.map((e) => e.user_properties).filter(Boolean).find((p) => p.$prepend?.demo_prepend);
  check("Every property operation is sent", ops && ["$set", "$setOnce", "$add", "$append", "$prepend", "$preInsert", "$postInsert", "$remove"].every((o) => ops[o]), JSON.stringify(ops));
  await click("button", "Unset properties");
  const before = last("Order Cancelled").device_id;
  const sessionBefore = events.at(-1).session_id;
  await click("button", "Start a session");
  await click("button", "Ask for help");
  await click("button", "Flush events");
  await settle();
  check("Properties are unset", events.some((e) => e.user_properties?.$unset?.demo_set));
  check("A new session starts", last("Guide Requested").session_id > sessionBefore);
  await click("button", "Act as a new device");
  await click("button", "Send a bad event");
  await settle();
  check("Device ID changes, user stays", last("test_unplanned_event").device_id !== before && last("test_unplanned_event").user_id === userId);

  // Autocapture. Web vitals are sent when the tab is hidden, so hide it.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.visibilityState;
  });
  await settle();
  for (const name of ["[Amplitude] Page Viewed", "session_start", "session_end", "[Amplitude] Element Clicked", "[Amplitude] Element Changed", "[Amplitude] Form Started", "[Amplitude] Form Submitted", "[Amplitude] File Downloaded", "[Amplitude] Rage Click", "[Amplitude] Dead Click", "[Amplitude] Network Request", "[Amplitude] Web Vitals"]) {
    check(`Autocapture: ${name}`, named(name).length > 0);
  }
  check("Session Replay uploads recordings", replays.length > 0, replays.length);
  check("Events carry a Session Replay ID", events.some((e) => e.event_properties?.["[Amplitude] Session Replay ID"]));

  // Sign out
  await page.goto(`${BASE}/account`);
  await settle();
  await click("button", "Sign out");
  await settle();
  const signedOutDevice = last("Signed Out").device_id;
  check("Signed Out still belongs to the user", last("Signed Out").user_id === userId);
  await page.goto(`${BASE}/orders`);
  await settle();
  check("After sign out the visitor is anonymous on a new device ID", !last("Order List Viewed").user_id && last("Order List Viewed").device_id !== signedOutDevice, JSON.stringify([last("Order List Viewed").user_id, last("Order List Viewed").device_id]));

  // Opt out
  await page.goto(`${BASE}/test-lab`);
  await click("button", "Change my choice");
  await settle();
  await click("button", "Turn off analytics");
  await settle();
  const count = events.length;
  await click("button", "Ask for help");
  await page.goto(`${BASE}/products`);
  await settle();
  check("Turning analytics off stops events, also after a reload", events.length === count, events.slice(count).map((e) => e.event_type).join());
  await page.goto(`${BASE}/test-lab`);
  await click("button", "Change my choice");
  await click("button", "Allow analytics");
  await click("button", "Ask for help");
  await settle();
  check("Turning analytics on resumes events", events.slice(count).some((e) => e.event_type === "Guide Requested"));

  // Whole-run checks
  const text = JSON.stringify(events.filter((e) => !e.event_type.startsWith("[Amplitude]")));
  check("No name, email, phone, street or card number in the store's own events", !/driver@example|Test Driver|0500000000|12 Example Street|4242/.test(text));
  const auto = JSON.stringify(events.filter((e) => e.event_type.startsWith("[Amplitude]")));
  check("No name, email, phone, street or card number in autocaptured events", !/driver@example|Test Driver|0500000000|12 Example Street|4242 ?4242/.test(auto), auto.match(/.{120}(driver@example|Test Driver|0500000000|12 Example Street|4242 ?4242).{40}/)?.[0]);
  const failed = await page.evaluate(() => window.__gtmLog.filter((l) => l.status && l.status !== "ok"));
  check("No GTM tag failed", failed.length === 0, JSON.stringify(failed));
  check("No page errors", errors.length === 0, errors.join(" | "));
} catch (e) {
  check("Run finished", false, String(e));
} finally {
  mkdirSync(path.join(here, "results"), { recursive: true });
  writeFileSync(path.join(here, "results/events.json"), JSON.stringify(events, null, 2));
  await browser.close();
  server.kill();
}
const counts = {};
events.forEach((e) => { counts[e.event_type] = (counts[e.event_type] ?? 0) + 1; });
console.log("\nEvents received:", counts);
if (process.env.VERBOSE) console.log([...outside]);
const failures = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failures} of ${results.length} checks passed`);
process.exit(failures ? 1 : 0);
