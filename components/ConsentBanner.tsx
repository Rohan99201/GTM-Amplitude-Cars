"use client";

import { useEffect, useState } from "react";
import { setConsent } from "@/lib/tracking";

const COOKIE = "kb_consent";
const EVENT = "kerbline:open-consent";

/** Re-open the banner from anywhere, for example the Test lab. */
export const openConsent = () => window.dispatchEvent(new Event(EVENT));

export function ConsentBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(!document.cookie.includes(`${COOKIE}=`));
    const show = () => setOpen(true);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  function choose(value: "granted" | "denied") {
    // GTM reads this cookie on the next page load. The push applies it now.
    document.cookie = `${COOKIE}=${value}; path=/; max-age=15552000; SameSite=Lax`;
    setConsent(value);
    setOpen(false);
  }

  if (!open) return null;
  return (
    <section className="consent" aria-label="Analytics choice">
      <p>We use analytics to see how the store is used. You can turn it off at any time.</p>
      <div>
        <button type="button" className="btn" onClick={() => choose("granted")}>Allow analytics</button>
        <button type="button" className="btn btn-quiet" onClick={() => choose("denied")}>Turn off analytics</button>
      </div>
    </section>
  );
}
