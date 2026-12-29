"use client";

/**
 * Cart, account and orders. This is a demo, so everything lives in the visitor's
 * own browser (localStorage). There is no database to set up.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { productById, type Product, type Vehicle } from "./catalog";
import {
  FREE_DELIVERY_FROM, PROMO_CODES, SHIPPING_METHODS, VAT_RATE, round2,
  type PaymentMethodId, type ShippingMethodId,
} from "./config";

export type CartLine = { productId: string; quantity: number };
export type User = {
  id: string; name: string; email: string; accountType: "personal" | "workshop"; workshopName?: string;
};
export type Address = { name: string; email: string; phone: string; street: string; city: string; emirate: string };
export type OrderLine = { productId: string; quantity: number; unitPrice: number; refunded: number };
export type Refund = { id: string; at: string; amount: number; reason: string; lines: { productId: string; quantity: number }[] };
export type OrderStatus = "processing" | "shipped" | "delivered" | "cancelled";
export type Order = {
  id: string; placedAt: string; status: OrderStatus; lines: OrderLine[];
  itemsTotal: number; discount: number; shipping: number; total: number; vat: number;
  promo: string | null; shippingMethod: ShippingMethodId; paymentMethod: PaymentMethodId;
  address: Address; refunds: Refund[]; cancelReason?: string; tracked: boolean;
};

type State = {
  cart: CartLine[]; vehicle: Vehicle | null; user: User | null; promo: string | null;
  address: Address | null; shippingMethod: ShippingMethodId | null; orders: Order[];
};
const EMPTY: State = { cart: [], vehicle: null, user: null, promo: null, address: null, shippingMethod: null, orders: [] };
const KEY = "kerbline.v1";

export type Line = { product: Product; quantity: number; unitPrice: number; lineTotal: number };
export type Totals = { itemsTotal: number; discount: number; shipping: number; total: number; vat: number; itemCount: number };

export function shippingPrice(method: ShippingMethodId, merchandise: number): number {
  if (method === "standard" && merchandise >= FREE_DELIVERY_FROM) return 0;
  return SHIPPING_METHODS.find((m) => m.id === method)!.price;
}

type Store = State & {
  ready: boolean;
  lines: Line[];
  totals: Totals;
  update: (patch: Partial<State> | ((s: State) => Partial<State>)) => void;
  updateOrder: (id: string, patch: (o: Order) => Partial<Order>) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved) setState({ ...EMPTY, ...JSON.parse(saved) });
    } catch {
      // Storage is blocked or damaged: start with an empty store.
    }
    loaded.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !loaded.current) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage is blocked: the store still works until the tab closes.
    }
  }, [state, ready]);

  const update = useCallback<Store["update"]>((patch) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const updateOrder = useCallback<Store["updateOrder"]>((id, patch) => {
    setState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch(o) } : o)) }));
  }, []);

  const value = useMemo<Store>(() => {
    const percentOff = state.promo ? PROMO_CODES[state.promo]?.percentOff ?? 0 : 0;
    const lines: Line[] = state.cart.flatMap((l) => {
      const product = productById(l.productId);
      if (!product) return [];
      // The discount is taken off each unit, so product revenue always adds up to the order.
      const unitPrice = round2(product.price * (1 - percentOff / 100));
      return [{ product, quantity: l.quantity, unitPrice, lineTotal: round2(unitPrice * l.quantity) }];
    });
    const itemsTotal = round2(lines.reduce((n, l) => n + l.product.price * l.quantity, 0));
    const merchandise = round2(lines.reduce((n, l) => n + l.lineTotal, 0));
    const shipping = state.shippingMethod && lines.length ? shippingPrice(state.shippingMethod, merchandise) : 0;
    const total = round2(merchandise + shipping);
    const totals: Totals = {
      itemsTotal,
      discount: round2(itemsTotal - merchandise),
      shipping,
      total,
      vat: round2((total * VAT_RATE) / (1 + VAT_RATE)),
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    };
    return { ...state, ready, lines, totals, update, updateOrder };
  }, [state, ready, update, updateOrder]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}

/** A stable, non-personal ID made from the email, so the same person gets the same Amplitude user. */
export function userIdFromEmail(email: string): string {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (const ch of email.trim().toLowerCase()) {
    a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    b = Math.imul(b + ch.charCodeAt(0), 0x85ebca6b) >>> 0;
  }
  return `kb_${a.toString(16).padStart(8, "0")}${b.toString(16).padStart(8, "0")}`;
}

export const newOrderId = () => `KL-${Date.now().toString(36).toUpperCase()}`;
