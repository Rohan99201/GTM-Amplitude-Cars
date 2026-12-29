"use client";

import { productById } from "@/lib/catalog";
import { money, round2 } from "@/lib/config";
import type { Order } from "@/lib/store";
import { PartArt } from "./PartArt";

const STATUS = { processing: "Being packed", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled" } as const;

export const refundedTotal = (o: Order) => round2(o.refunds.reduce((n, r) => n + r.amount, 0));

export function StatusTag({ order }: { order: Order }) {
  const all = order.lines.every((l) => l.refunded === l.quantity);
  const some = order.lines.some((l) => l.refunded > 0);
  const text = order.status === "cancelled" ? STATUS.cancelled : all ? "Refunded" : some ? "Partly refunded" : STATUS[order.status];
  return <span className={`status status-${order.status === "cancelled" || some ? "reversed" : order.status}`} data-testid="order-status">{text}</span>;
}

export function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="lines">
      {order.lines.map((l) => {
        const p = productById(l.productId);
        if (!p) return null;
        return (
          <li key={l.productId}>
            <div className="line-art"><PartArt art={p.art} /></div>
            <div>{p.name}<p className="card-brand">{l.quantity} x {money(l.unitPrice)}{l.refunded > 0 && `, ${l.refunded} refunded`}</p></div>
            <b>{money(round2(l.unitPrice * l.quantity))}</b>
          </li>
        );
      })}
    </ul>
  );
}

export function OrderTotals({ order }: { order: Order }) {
  const refunded = refundedTotal(order);
  return (
    <dl className="totals">
      <div><dt>Items</dt><dd>{money(order.itemsTotal)}</dd></div>
      {order.discount > 0 && <div className="saving"><dt>Discount {order.promo}</dt><dd>{money(-order.discount)}</dd></div>}
      <div><dt>Delivery</dt><dd>{order.shipping ? money(order.shipping) : "Free"}</dd></div>
      <div className="grand"><dt>Total, including {money(order.vat)} VAT</dt><dd>{money(order.total)}</dd></div>
      {refunded > 0 && <div className="saving"><dt>Refunded</dt><dd>{money(-refunded)}</dd></div>}
    </dl>
  );
}
