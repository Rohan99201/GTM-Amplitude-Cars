"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Summary } from "./Summary";

const STEPS = ["Your details", "Delivery", "Payment"];

export function CheckoutShell({ step, needs, children }: { step: 1 | 2 | 3; needs?: { ok: boolean; href: string; label: string }; children: React.ReactNode }) {
  const { ready, lines } = useStore();
  if (!ready) return <div className="wrap section" />;
  if (lines.length === 0 || (needs && !needs.ok)) {
    const cart = lines.length === 0;
    return (
      <div className="wrap section empty">
        <h1>{cart ? "Your cart is empty" : "One step first"}</h1>
        <p>{cart ? "Add a part to your cart to check out." : needs!.label}</p>
        <Link className="btn" href={cart ? "/products" : needs!.href}>{cart ? "Browse parts" : "Go to that step"}</Link>
      </div>
    );
  }
  return (
    <div className="wrap section">
      <h1>Checkout</h1>
      <ol className="steps">
        {STEPS.map((s, i) => <li key={s} aria-current={i + 1 === step ? "step" : undefined} className={i + 1 < step ? "done" : undefined}>{s}</li>)}
      </ol>
      <div className="two-col">
        <div>{children}</div>
        <Summary showItems />
      </div>
    </div>
  );
}
