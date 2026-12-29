"use client";

import { money } from "@/lib/config";
import { useStore } from "@/lib/store";

export function Summary({ children, showItems = false }: { children?: React.ReactNode; showItems?: boolean }) {
  const { lines, totals, promo, shippingMethod } = useStore();
  return (
    <aside className="summary" aria-label="Order summary">
      <h2>Summary</h2>
      {showItems && (
        <ul className="summary-items">
          {lines.map((l) => <li key={l.product.id}><span>{l.quantity} x {l.product.name}</span><span>{money(l.product.price * l.quantity)}</span></li>)}
        </ul>
      )}
      <dl>
        <div><dt>Items ({totals.itemCount})</dt><dd>{money(totals.itemsTotal)}</dd></div>
        {totals.discount > 0 && <div className="saving"><dt>Discount {promo}</dt><dd>{money(-totals.discount)}</dd></div>}
        <div><dt>Delivery</dt><dd>{shippingMethod ? (totals.shipping ? money(totals.shipping) : "Free") : "Chosen at checkout"}</dd></div>
        <div className="grand"><dt>Total</dt><dd>{money(totals.total)}</dd></div>
      </dl>
      <p className="hint">Includes {money(totals.vat)} VAT.</p>
      {children}
    </aside>
  );
}
