"use client";

import Link from "next/link";
import { StatusTag } from "@/components/OrderParts";
import { money } from "@/lib/config";
import { useStore } from "@/lib/store";
import { track, useTrackOnce } from "@/lib/tracking";

export default function OrdersPage() {
  const { orders, ready } = useStore();
  useTrackOnce(ready ? "orders" : null, () => track("Order List Viewed", { order_count: orders.length }));

  if (!ready) return <div className="wrap section" />;
  if (orders.length === 0) {
    return (
      <div className="wrap section empty">
        <h1>No orders yet</h1>
        <p>Orders you place in this browser appear here. You can cancel or return them from this page.</p>
        <Link className="btn" href="/products">Browse parts</Link>
      </div>
    );
  }
  return (
    <div className="wrap section narrow">
      <h1>Orders</h1>
      <ul className="order-list">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`}>
              <b>{o.id}</b>
              <span>{new Date(o.placedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
              <StatusTag order={o} />
              <span>{money(o.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
