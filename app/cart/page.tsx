"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PartArt } from "@/components/PartArt";
import { Summary } from "@/components/Summary";
import { PROMO_CODES, money } from "@/lib/config";
import { useStore, type Line } from "@/lib/store";
import { cartProps } from "@/lib/orders";
import { productProps, track, useTrackOnce } from "@/lib/tracking";

export default function CartPage() {
  const router = useRouter();
  const store = useStore();
  const { ready, lines, totals, promo, update } = store;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useTrackOnce(ready ? "cart" : null, () => track("Cart Viewed", cartProps(lines, totals, promo)));

  function setQuantity(line: Line, quantity: number) {
    update((s) => ({ cart: quantity === 0 ? s.cart.filter((l) => l.productId !== line.product.id) : s.cart.map((l) => (l.productId === line.product.id ? { ...l, quantity } : l)) }));
    if (quantity === 0) {
      track("Product Removed", { ...productProps(line.product), quantity: line.quantity, line_value: line.lineTotal, source: "cart" });
    } else {
      track("Cart Quantity Changed", { ...productProps(line.product), previous_quantity: line.quantity, quantity });
    }
  }

  function applyPromo(e: React.FormEvent) {
    e.preventDefault();
    const entered = code.trim().toUpperCase();
    const found = PROMO_CODES[entered];
    if (found?.active) {
      update({ promo: entered });
      setError("");
      setCode("");
      track("Promo Code Applied", { promo_code: entered, percent_off: found.percentOff, cart_value: totals.itemsTotal });
    } else {
      const reason = found ? "expired" : "not_found";
      setError(found ? `${entered} has expired.` : `We don't recognise ${entered}. Check the spelling.`);
      track("Promo Code Rejected", { promo_code: entered, reason, cart_value: totals.itemsTotal });
    }
  }

  if (!ready) return <div className="wrap section" />;
  if (lines.length === 0) {
    return (
      <div className="wrap section empty">
        <h1>Your cart is empty</h1>
        <p>Choose your car first and we will only show parts that fit it.</p>
        <Link className="btn" href="/products">Browse parts</Link>
      </div>
    );
  }

  return (
    <div className="wrap section">
      <h1>Cart</h1>
      <div className="two-col">
        <ul className="lines">
          {lines.map((l) => (
            <li key={l.product.id}>
              <div className="line-art"><PartArt art={l.product.art} /></div>
              <div>
                <Link href={`/products/${l.product.slug}`}>{l.product.name}</Link>
                <p className="card-brand">{l.product.brand}</p>
                <div className="line-actions">
                  <label>Quantity
                    <select value={l.quantity} onChange={(e) => setQuantity(l, Number(e.target.value))}>
                      {Array.from({ length: Math.max(l.quantity, Math.min(8, l.product.stock)) }, (_, i) => <option key={i}>{i + 1}</option>)}
                    </select>
                  </label>
                  <button type="button" className="link" onClick={() => setQuantity(l, 0)} aria-label={`Remove ${l.product.name}`}>Remove</button>
                </div>
              </div>
              <b>{money(l.product.price * l.quantity)}</b>
            </li>
          ))}
        </ul>
        <Summary>
          {promo ? (
            <p className="promo-on">Code {promo} applied. <button type="button" className="link" onClick={() => { track("Promo Code Removed", { promo_code: promo }); update({ promo: null }); }}>Remove</button></p>
          ) : (
            <form className="promo-form" onSubmit={applyPromo}>
              <label>Promo code<input className="amp-unmask" value={code} onChange={(e) => setCode(e.target.value)} required /></label>
              <button type="submit" className="btn btn-quiet">Apply</button>
              {error && <p className="error" role="alert">{error}</p>}
            </form>
          )}
          <button type="button" className="btn btn-wide" onClick={() => { track("Checkout Started", cartProps(lines, totals, promo)); router.push("/checkout"); }}>Go to checkout</button>
        </Summary>
      </div>
    </div>
  );
}
