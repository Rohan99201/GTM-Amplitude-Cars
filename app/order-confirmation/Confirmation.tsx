"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { OrderItems, OrderTotals } from "@/components/OrderParts";
import { SHIPPING_METHODS } from "@/lib/config";
import { trackOrderCompleted } from "@/lib/orders";
import { useStore } from "@/lib/store";
import { useTrackOnce } from "@/lib/tracking";

export function Confirmation() {
  const id = useSearchParams().get("id");
  const { orders, ready, updateOrder } = useStore();
  const order = orders.find((o) => o.id === id);

  // The saved "tracked" flag stops a refresh from counting the order twice.
  useTrackOnce(ready && order && !order.tracked ? order.id : null, () => {
    trackOrderCompleted(order!);
    updateOrder(order!.id, () => ({ tracked: true }));
  });

  if (!ready) return <div className="wrap section" />;
  if (!order) {
    return (
      <div className="wrap section empty">
        <h1>We can’t find that order</h1>
        <p>Orders are kept in the browser that placed them. Open your order list to see what is saved here.</p>
        <Link className="btn" href="/orders">See orders</Link>
      </div>
    );
  }
  return (
    <div className="wrap section narrow">
      <h1>Order confirmed</h1>
      <p className="lead">Order <b data-testid="order-id">{order.id}</b> is being packed. {SHIPPING_METHODS.find((m) => m.id === order.shippingMethod)!.name}: {SHIPPING_METHODS.find((m) => m.id === order.shippingMethod)!.detail.toLowerCase()}.</p>
      <OrderItems order={order} />
      <OrderTotals order={order} />
      <p className="actions"><Link className="btn" href={`/orders/${order.id}`}>View or cancel order</Link><Link className="btn btn-quiet" href="/products">Keep shopping</Link></p>
    </div>
  );
}
