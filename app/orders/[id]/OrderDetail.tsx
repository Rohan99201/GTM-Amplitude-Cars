"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderItems, OrderTotals, StatusTag } from "@/components/OrderParts";
import { productById } from "@/lib/catalog";
import { SHIPPING_METHODS, money, round2 } from "@/lib/config";
import { trackOrderReversed } from "@/lib/orders";
import { useStore, type Order } from "@/lib/store";
import { track, useTrackOnce } from "@/lib/tracking";

const CANCEL_REASONS = ["Ordered by mistake", "Found it cheaper elsewhere", "Delivery takes too long", "Wrong part for my car"];
const REFUND_REASONS = ["Does not fit my car", "Arrived damaged", "Not as described", "No longer needed"];

export function OrderDetail({ id }: { id: string }) {
  const { orders, ready } = useStore();
  const order = orders.find((o) => o.id === id);

  useTrackOnce(ready && order ? order.id : null, () =>
    track("Order Detail Viewed", { order_id: order!.id, order_status: order!.status, order_total: order!.total }),
  );

  if (!ready) return <div className="wrap section" />;
  if (!order) {
    return (
      <div className="wrap section empty">
        <h1>We can’t find that order</h1>
        <p>Orders are kept in the browser that placed them.</p>
        <Link className="btn" href="/orders">See orders</Link>
      </div>
    );
  }
  return (
    <div className="wrap section narrow">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/orders">Orders</Link></nav>
      <div className="section-head"><h1>Order {order.id}</h1><StatusTag order={order} /></div>
      <p className="lead amp-mask">{SHIPPING_METHODS.find((m) => m.id === order.shippingMethod)!.name} to {order.address.name}, {order.address.street}, {order.address.city}, {order.address.emirate}</p>
      <OrderItems order={order} />
      <OrderTotals order={order} />
      {order.refunds.map((r) => <p key={r.id} className="notice">{money(r.amount)} refunded. Reason: {r.reason.toLowerCase()}. Reference {r.id}.</p>)}
      {order.status === "cancelled" && order.refunds.length === 0 && <p className="notice">Cancelled before payment, so there is nothing to refund.</p>}
      {(order.status === "processing") && <CancelOrder order={order} />}
      {(order.status === "delivered") && <RefundOrder order={order} />}
      {(order.status === "processing" || order.status === "shipped") && <DemoProgress order={order} />}
    </div>
  );
}

function CancelOrder({ order }: { order: Order }) {
  const { updateOrder } = useStore();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const paid = order.paymentMethod !== "cash_on_delivery";
    const amount = paid ? order.total : 0;
    const lines = order.lines.map((l) => ({ productId: l.productId, quantity: l.quantity }));
    trackOrderReversed(order, { event: "Order Cancelled", reason, amount, refundType: "full", lines });
    updateOrder(order.id, () => ({
      status: "cancelled",
      cancelReason: reason,
      refunds: paid ? [{ id: `RF-${Date.now().toString(36).toUpperCase()}`, at: new Date().toISOString(), amount, reason, lines }] : [],
    }));
  }

  if (!open) return <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>Cancel order</button>;
  return (
    <form className="form panel" id="cancel-order" name="cancel-order" onSubmit={submit}>
      <h2>Cancel this order</h2>
      <label>Reason
        <select value={reason} required onChange={(e) => setReason(e.target.value)}>
          <option value="">Choose a reason</option>
          {CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <p className="hint">{order.paymentMethod === "cash_on_delivery" ? "You have not paid yet, so there is nothing to refund." : `${money(order.total)} goes back to the way you paid.`}</p>
      <p className="actions"><button className="btn" type="submit">Cancel order</button><button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Keep order</button></p>
    </form>
  );
}

function RefundOrder({ order }: { order: Order }) {
  const { updateOrder } = useStore();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const available = order.lines.filter((l) => l.quantity > l.refunded);
  const amount = round2(available.reduce((n, l) => n + l.unitPrice * (qty[l.productId] ?? 0), 0));

  if (available.length === 0) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const lines = available.map((l) => ({ productId: l.productId, quantity: qty[l.productId] ?? 0 })).filter((l) => l.quantity > 0);
    if (lines.length === 0) return;
    const refundId = `RF-${Date.now().toString(36).toUpperCase()}`;
    const everything = order.lines.every((l) => l.refunded === 0 && (qty[l.productId] ?? 0) === l.quantity);
    trackOrderReversed(order, { event: "Order Refunded", reason, amount, refundId, refundType: everything ? "full" : "partial", lines });
    updateOrder(order.id, (o) => ({
      lines: o.lines.map((l) => ({ ...l, refunded: l.refunded + (qty[l.productId] ?? 0) })),
      refunds: [...o.refunds, { id: refundId, at: new Date().toISOString(), amount, reason, lines }],
    }));
    setQty({});
    setReason("");
    setOpen(false);
  }

  if (!open) return <button type="button" className="btn btn-quiet" onClick={() => { track("Refund Started", { order_id: order.id }); setOpen(true); }}>Return items</button>;
  return (
    <form className="form panel" id="refund-order" name="refund-order" onSubmit={submit}>
      <h2>Return items</h2>
      {available.map((l) => (
        <label key={l.productId}>{productById(l.productId)?.name}
          <select value={qty[l.productId] ?? 0} onChange={(e) => setQty({ ...qty, [l.productId]: Number(e.target.value) })}>
            {Array.from({ length: l.quantity - l.refunded + 1 }, (_, i) => <option key={i} value={i}>{i === 0 ? "Keep" : `Return ${i}`}</option>)}
          </select>
        </label>
      ))}
      <label>Reason
        <select value={reason} required onChange={(e) => setReason(e.target.value)}>
          <option value="">Choose a reason</option>
          {REFUND_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <p className="hint">Delivery charges are not refunded on returns.</p>
      <p className="actions"><button className="btn" type="submit" disabled={amount === 0}>{amount ? `Refund ${money(amount)}` : "Choose items to return"}</button><button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Keep everything</button></p>
    </form>
  );
}

function DemoProgress({ order }: { order: Order }) {
  const { updateOrder } = useStore();
  const next = order.status === "processing" ? "shipped" : "delivered";
  return (
    <div className="demo-tool">
      <p>Demo control: move this order along so you can test returns.</p>
      <button type="button" className="btn btn-quiet" onClick={() => { track(next === "shipped" ? "Order Shipped" : "Order Delivered", { order_id: order.id, shipping_method: order.shippingMethod }); updateOrder(order.id, () => ({ status: next })); }}>
        {next === "shipped" ? "Mark as shipped" : "Mark as delivered"}
      </button>
    </div>
  );
}
