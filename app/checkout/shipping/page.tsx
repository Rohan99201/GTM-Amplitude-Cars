"use client";

import { useRouter } from "next/navigation";
import { CheckoutShell } from "@/components/CheckoutShell";
import { SHIPPING_METHODS, money, round2 } from "@/lib/config";
import { cartProps } from "@/lib/orders";
import { shippingPrice, useStore } from "@/lib/store";
import { track } from "@/lib/tracking";

export default function ShippingPage() {
  const router = useRouter();
  const { address, shippingMethod, update, lines, totals, promo } = useStore();
  const merchandise = round2(lines.reduce((n, l) => n + l.lineTotal, 0));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!shippingMethod) return;
    track("Shipping Method Submitted", { ...cartProps(lines, totals, promo), shipping_method: shippingMethod, shipping_cost: totals.shipping });
    router.push("/checkout/payment");
  }

  return (
    <CheckoutShell step={2} needs={{ ok: !!address, href: "/checkout", label: "Add your details so we know where to deliver." }}>
      <form className="form" id="checkout-shipping" name="checkout-shipping" onSubmit={submit}>
        <h2>Delivery</h2>
        {address && <p className="amp-mask">Deliver to {address.name}, {address.street}, {address.city}, {address.emirate}</p>}
        <div className="options">
          {SHIPPING_METHODS.map((m) => {
            const price = shippingPrice(m.id, merchandise);
            return (
              <label key={m.id} className="option">
                <input type="radio" name="shipping" required checked={shippingMethod === m.id} onChange={() => update({ shippingMethod: m.id })} />
                <span><b>{m.name}</b>{m.detail}</span>
                <span>{price ? money(price) : "Free"}</span>
              </label>
            );
          })}
        </div>
        <button className="btn" type="submit">Continue to payment</button>
      </form>
    </CheckoutShell>
  );
}
