import { categoryName, productById } from "./catalog";
import { CURRENCY, round2 } from "./config";
import type { Line, Order, OrderLine, Totals } from "./store";
import { productLine, track, trackRevenue, type Props } from "./tracking";

const categoriesOf = (lines: { product: { category: string } }[]) => [...new Set(lines.map((l) => categoryName(l.product.category)))];

export function cartProps(lines: Line[], totals: Totals, promo: string | null): Props {
  return {
    cart_value: round2(lines.reduce((n, l) => n + l.lineTotal, 0)),
    currency: CURRENCY,
    item_count: totals.itemCount,
    promo_code: promo ?? "none",
    categories: categoriesOf(lines),
    products: lines.map((l) => productLine(l.product, l.quantity, l.unitPrice)),
  };
}

const withProduct = (lines: OrderLine[]) =>
  lines.flatMap((l) => {
    const product = productById(l.productId);
    return product ? [{ ...l, product }] : [];
  });

/** merchandise_value always equals the sum of the revenue events sent alongside. */
export function trackOrderCompleted(order: Order) {
  const lines = withProduct(order.lines);
  track("Order Completed", {
    order_id: order.id,
    order_date: order.placedAt.slice(0, 10),
    order_total: order.total,
    merchandise_value: round2(order.itemsTotal - order.discount),
    shipping_cost: order.shipping,
    discount: order.discount,
    vat: order.vat,
    currency: CURRENCY,
    item_count: lines.reduce((n, l) => n + l.quantity, 0),
    promo_code: order.promo ?? "none",
    shipping_method: order.shippingMethod,
    payment_method: order.paymentMethod,
    emirate: order.address.emirate,
    categories: categoriesOf(lines),
    products: lines.map((l) => productLine(l.product, l.quantity, l.unitPrice)),
  });
  lines.forEach((l) => trackRevenue({ product: l.product, unitPrice: l.unitPrice, quantity: l.quantity, type: "purchase", orderId: order.id }));
}

export function trackOrderReversed(
  order: Order,
  reversal: {
    event: "Order Cancelled" | "Order Refunded";
    reason: string;
    amount: number;
    refundType: "full" | "partial";
    refundId?: string;
    lines: { productId: string; quantity: number }[];
  },
) {
  const lines = withProduct(
    reversal.lines.flatMap((r) => {
      const original = order.lines.find((l) => l.productId === r.productId);
      return original ? [{ ...original, quantity: r.quantity }] : [];
    }),
  );
  track(reversal.event, {
    order_id: order.id,
    ...(reversal.refundId ? { refund_id: reversal.refundId } : {}),
    reason: reversal.reason,
    refund_type: reversal.refundType,
    refund_amount: reversal.amount,
    merchandise_value: round2(lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0)),
    currency: CURRENCY,
    payment_method: order.paymentMethod,
    order_status_before: order.status,
    item_count: lines.reduce((n, l) => n + l.quantity, 0),
    products: lines.map((l) => productLine(l.product, l.quantity, l.unitPrice)),
  });
  lines.forEach((l) => trackRevenue({ product: l.product, unitPrice: l.unitPrice, quantity: l.quantity, type: "refund", orderId: order.id }));
}
