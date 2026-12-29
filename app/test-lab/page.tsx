"use client";

import { useState } from "react";
import { openConsent } from "@/components/ConsentBanner";
import { setEventLog } from "@/components/EventLog";
import { GTM_ENABLED, GTM_ID } from "@/lib/config";
import { pushCommand, track } from "@/lib/tracking";
import { useExperiment } from "@/lib/useExperiment";

function Test({ title, expect, children }: { title: string; expect: string; children: React.ReactNode }) {
  return (
    <section className="test">
      <div><h3>{title}</h3><p>{expect}</p></div>
      <div className="test-action">{children}</div>
    </section>
  );
}

export default function TestLabPage() {
  const [note, setNote] = useState("");
  const variant = useExperiment("pdp-add-to-cart");

  async function failRequest() {
    const res = await fetch("/api/simulate-error");
    setNote(`The request returned ${res.status}. Look for [Amplitude] Network Request.`);
  }

  return (
    <div className="wrap section">
      <h1>Test lab</h1>
      <p className="lead">Each button triggers one Amplitude feature. The text beside it says what should arrive in Amplitude.</p>
      <p className={GTM_ENABLED ? "notice" : "notice notice-warn"}>
        {GTM_ENABLED ? `GTM container ${GTM_ID} is set up on this site.` : "GTM is not connected yet. Set NEXT_PUBLIC_GTM_ID, then restart or redeploy the site."}
      </p>
      {note && <p className="notice" role="status">{note}</p>}

      <h2>Check what is sent</h2>
      <Test title="dataLayer log" expect="Shows every dataLayer push in a panel, so you can compare it with GTM Preview and Amplitude.">
        <button type="button" className="btn btn-quiet" onClick={() => setEventLog(true)}>Show the log</button>
      </Test>
      <Test title="Send now" expect="Sends queued events straight away instead of waiting for the next batch.">
        <button type="button" className="btn btn-quiet" onClick={() => pushCommand("amplitudeFlush")}>Flush events</button>
      </Test>
      <Test title="Analytics choice" expect="Turning analytics off stops all events. Turning it on again resumes them.">
        <button type="button" className="btn btn-quiet" onClick={openConsent}>Change my choice</button>
      </Test>

      <h2>Autocapture</h2>
      <Test title="Rage click" expect="Click 4 times within a second: [Amplitude] Rage Click.">
        <button type="button" className="btn btn-quiet" id="rage-target">Click me fast</button>
      </Test>
      <Test title="Dead click" expect="Click once and wait 3 seconds: [Amplitude] Dead Click. This button does nothing on purpose.">
        <button type="button" className="btn btn-quiet" id="dead-target">I do nothing</button>
      </Test>
      <Test title="Failed request" expect="Calls an address that returns HTTP 500: [Amplitude] Network Request.">
        <button type="button" className="btn btn-quiet" onClick={failRequest}>Make a request fail</button>
      </Test>
      <Test title="File download" expect="[Amplitude] File Downloaded, with the file name and extension.">
        <a className="btn btn-quiet" href="/guides/fitting-guide.pdf" download>Download the PDF</a>
      </Test>
      <Test title="Form" expect="Changing the field sends [Amplitude] Form Started. Sending it adds [Amplitude] Form Submitted.">
        <form id="test-form" name="test-form" className="mini-form" onSubmit={(e) => { e.preventDefault(); setNote("Form sent. Look for Form Started and Form Submitted."); }}>
          <input aria-label="Any text" name="message" placeholder="Type anything" required />
          <button type="submit" className="btn btn-quiet">Send</button>
        </form>
      </Test>

      <h2>User properties and identity</h2>
      <Test title="Every property operation" expect="Runs set, setOnce, add, append, prepend, preInsert, postInsert and remove on properties that start with demo_.">
        <button type="button" className="btn btn-quiet" onClick={() => pushCommand("identifyDemo")}>Update properties</button>
      </Test>
      <Test title="Remove properties" expect="Unsets the demo_ properties on this user.">
        <button type="button" className="btn btn-quiet" onClick={() => pushCommand("identifyDemoUnset")}>Unset properties</button>
      </Test>
      <Test title="New device" expect="Gives this browser a new device ID. A signed-in user keeps one profile across both devices.">
        <button type="button" className="btn btn-quiet" onClick={() => { const id = crypto.randomUUID(); pushCommand("deviceUpdate", { device_id: id }); setNote(`New device ID: ${id}`); }}>Act as a new device</button>
      </Test>
      <Test title="New session" expect="Starts a new session, with session end and start events.">
        <button type="button" className="btn btn-quiet" onClick={() => { const id = Date.now(); pushCommand("sessionUpdate", { session_id: id }); setNote(`New session ID: ${id}`); }}>Start a session</button>
      </Test>

      <h2>Guides, experiments and data quality</h2>
      <Test title="Guide or survey trigger" expect="Sends Guide Requested. Use this event as the trigger for a guide or survey in Amplitude.">
        <button type="button" className="btn btn-quiet" onClick={() => track("Guide Requested", { topic: "fitting_help" })}>Ask for help</button>
      </Test>
      <Test title="Feature experiment" expect={`Flag pdp-add-to-cart is showing: ${variant}. The treatment changes the button text on product pages.`}>
        <a className="btn btn-quiet" href="/products/ceramic-front-brake-pads">Open a product page</a>
      </Test>
      <Test title="Unplanned event" expect="Sends an event that is not in your tracking plan, so you can see how Amplitude Data flags it.">
        <button type="button" className="btn btn-quiet" onClick={() => track("test_unplanned_event", { typo_proprety: true })}>Send a bad event</button>
      </Test>
    </div>
  );
}
