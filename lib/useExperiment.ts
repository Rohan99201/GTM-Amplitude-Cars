"use client";

import { useEffect, useState } from "react";

/**
 * Reads an Amplitude Feature Experiment variant. The client is loaded by GTM, which
 * announces it with "kerbline:experiment-ready". Without it, the control is shown.
 * Calling variant() is what sends the exposure, so only call this where the
 * difference is visible.
 */
export function useExperiment(flag: string): string {
  const [variant, setVariant] = useState("control");
  useEffect(() => {
    const read = () => {
      const value = window.kerblineExperiment?.variant(flag)?.value;
      if (value) setVariant(value === "off" ? "control" : value);
    };
    read();
    window.addEventListener("kerbline:experiment-ready", read);
    return () => window.removeEventListener("kerbline:experiment-ready", read);
  }, [flag]);
  return variant;
}
