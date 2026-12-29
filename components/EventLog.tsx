"use client";

import { useEffect, useState } from "react";
import { onTrack, trackingHistory } from "@/lib/tracking";

const KEY = "kerbline.eventLog";
const EVENT = "kerbline:event-log";

export function setEventLog(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // Not remembered between visits when storage is blocked.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }));
}

/** Floating list of dataLayer pushes, newest first. Turned on from the Test lab. */
export function EventLog() {
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(true);
  const [, refresh] = useState(0);

  useEffect(() => {
    try {
      setOn(window.localStorage.getItem(KEY) === "1");
    } catch {
      // Leave it off.
    }
    const toggle = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    window.addEventListener(EVENT, toggle);
    const stop = onTrack(() => queueMicrotask(() => refresh((n) => n + 1)));
    return () => {
      window.removeEventListener(EVENT, toggle);
      stop();
    };
  }, []);

  if (!on) return null;
  const items = trackingHistory();
  return (
    <aside className="event-log amp-block" aria-label="dataLayer log">
      <header>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>dataLayer log ({items.length})</button>
        <button type="button" onClick={() => setEventLog(false)}>Hide</button>
      </header>
      {open && (
        <ul>
          {items.length === 0 && <li>Nothing sent yet. Use the store and events appear here.</li>}
          {items.map(({ at, entry }) => (
            <li key={`${at}-${String(entry.event_name ?? entry.event)}-${JSON.stringify(entry).length}`}>
              <details>
                <summary>{String(entry.event_name ?? entry.event)} <time>{new Date(at).toLocaleTimeString()}</time></summary>
                <pre>{JSON.stringify(entry, null, 2)}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
