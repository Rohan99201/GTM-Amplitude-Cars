"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckoutShell } from "@/components/CheckoutShell";
import { PAYMENT_METHODS, TEST_CARDS, money, type PaymentMethodId } from "@/lib/config";
import { cartProps } from "@/lib/orders";
import { newOrderId, useStore, type Order } from "@/lib/store";
import { track } from "@/lib/tracking";

const MESSAGES: Record<string, string> = {
  card_declined: "Your bank declined this card. Try another card or pay another way.",
  gateway_error: "The payment service did not respond. Your card was not charged. Try again.",
};

export default function PaymentPage() {
  const router = useRouter();
  const { address, shippingMethod, lines, totals, promo, update } = useStore();
  const [method, setMethod] = useState<PaymentMethodId>("card");
  const [card, setCard] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!address || !shippingMethod || busy) return;
    const testCard = TEST_CARDS[card.replace(/\D/g, "")];
    if (method !== "cash_on_delivery" && !testCard) {
      setError("This is a demo store. Use one of the test cards listed below.");
      return;
    }
    setBusy(true);
    setError("");
    const props = { ...cartProps(lines, totals, promo), payment_method: method, order_total: totals.total };
    track("Payment Submitted", props);

    let reason = "";
    try {
      const res = await fetch("/api/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The outcome is sent, never the number that was typed.
        body: JSON.stringify({ outcome: method === "cash_on_delivery" ? "approve" : testCard.outcome }),
      });
      if (!res.ok) reason = ((await res.json()) as { reason?: string }).reason ?? "gateway_error";
    } catch {
      reason = "gateway_error";
    }
    if (reason) {
      track("Payment Failed", { ...props, reason });
      setError(MESSAGES[reason] ?? MESSAGES.gateway_error);
      setBusy(false);
      return;
    }

    const order: Order = {
      id: newOrderId(),
      placedAt: new Date().toISOString(),
      status: "processing",
      lines: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, unitPrice: l.unitPrice, refunded: 0 })),
      itemsTotal: totals.itemsTotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      vat: totals.vat,
      promo,
      shippingMethod,
      paymentMethod: method,
      address,
      refunds: [],
      tracked: false,
    };
    setPlaced(true);
    update((s) => ({ orders: [order, ...s.orders], cart: [], promo: null, shippingMethod: null }));
    router.push(`/order-confirmation?id=${order.id}`);
  }

  if (placed) return <div className="wrap section"><p role="status">Placing your order…</p></div>;

  return (
    <CheckoutShell step={3} needs={{ ok: !!address && !!shippingMethod, href: address ? "/checkout/shipping" : "/checkout", label: "Choose a delivery method before you pay." }}>
      <form className="form" id="checkout-payment" name="checkout-payment" onSubmit={submit}>
        <h2>Payment</h2>
        <div className="options">
          {PAYMENT_METHODS.map((m) => (
            <label key={m.id} className="option">
              <input type="radio" name="payment" checked={method === m.id} onChange={() => { setMethod(m.id); setError(""); }} />
              <span><b>{m.name}</b>{m.detail}</span>
              <span>{m.id === "instalments" ? `4 x ${money(totals.total / 4)}` : ""}</span>
            </label>
          ))}
        </div>
        {method !== "cash_on_delivery" && (
          <div className="card-box amp-block">
            <label>Test card number
              <input inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" value={card} onChange={(e) => setCard(e.target.value)} required />
            </label>
            <ul className="hint">
              {Object.entries(TEST_CARDS).map(([n, c]) => (
                <li key={n}><button type="button" className="link" onClick={() => setCard(n.replace(/(.{4})(?=.)/g, "$1 "))}>{n.replace(/(.{4})(?=.)/g, "$1 ")}</button> {c.label}</li>
              ))}
            </ul>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Checking payment…" : `Place order for ${money(totals.total)}`}</button>
        <p className="hint">Demo store. No payment is taken and card numbers are never sent.</p>
      </form>
    </CheckoutShell>
  );
}
