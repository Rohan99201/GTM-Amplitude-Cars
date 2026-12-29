"use client";

/**
 * The only file that talks to the dataLayer.
 *
 * Contract with GTM: every behavioural event uses event "eventTracker", with the
 * real name in event_name and everything else in event_properties. The other GTM
 * events below each drive one Amplitude command (user ID, identify, group, revenue...).
 *
 * GTM merges objects from one push into the next, so a short products array would
 * keep leftovers from a longer one. Every push is therefore preceded by a reset.
 */

import { useEffect, useRef } from "react";
import type { Product } from "./catalog";
import { categoryName } from "./catalog";
import { CURRENCY } from "./config";

export type Props = Record<string, unknown>;
export type DataLayerEntry = { event: string } & Props;

declare global {
  interface Window {
    dataLayer?: unknown[];
    kerblineExperiment?: { variant: (flag: string) => { value?: string; payload?: unknown } };
  }
}

const RESET = {
  event_name: null,
  event_properties: null,
  user_properties: null,
  user_id: null,
  group: null,
  revenue: null,
  consent: null,
  device_id: null,
  session_id: null,
};

type Listener = (entry: DataLayerEntry) => void;
const listeners = new Set<Listener>();
const history: { at: number; entry: DataLayerEntry }[] = [];
export const trackingHistory = () => history;
export function onTrack(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function push(entry: DataLayerEntry) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ...RESET });
  window.dataLayer.push(entry);
  history.unshift({ at: Date.now(), entry });
  history.length = Math.min(history.length, 100);
  listeners.forEach((fn) => fn(entry));
}

function pageType(path: string): string {
  if (path === "/") return "home";
  if (path === "/products") return "plp";
  if (path.startsWith("/products/")) return "pdp";
  if (path === "/checkout") return "checkout_details";
  if (path === "/checkout/shipping") return "checkout_shipping";
  if (path === "/checkout/payment") return "checkout_payment";
  if (path === "/orders") return "order_list";
  if (path.startsWith("/orders/")) return "order_detail";
  return path.slice(1).replace(/[/-]/g, "_");
}

/** Send a behavioural event. */
export function track(eventName: string, properties: Props = {}) {
  push({
    event: "eventTracker",
    event_name: eventName,
    event_properties: { page_type: pageType(window.location.pathname), ...properties },
  });
}

export const setUser = (userId: string, userProperties: Props) =>
  push({ event: "userLogin", user_id: userId, user_properties: userProperties });

/**
 * Amplitude stamps the user ID on an event a moment after track() is called, so a reset
 * in the same tick would strip it from "Signed Out". The short wait lets that event leave first.
 */
export const clearUser = () => window.setTimeout(() => push({ event: "userLogout" }), 500);

/** Set user properties without changing the user ID. */
export const updateUser = (userProperties: Props) =>
  push({ event: "userUpdate", user_properties: userProperties });

export const setGroup = (type: string, name: string, properties: Props) =>
  push({ event: "groupUpdate", group: { type, name, properties } });

export const setConsent = (value: "granted" | "denied") => push({ event: "consentUpdate", consent: value });

/** One revenue event per product line. A refund is the same call with a negative price. */
export function trackRevenue(line: {
  product: Product;
  unitPrice: number;
  quantity: number;
  type: "purchase" | "refund";
  orderId: string;
}) {
  push({
    event: "revenueTracker",
    revenue: {
      productId: line.product.id,
      price: line.type === "refund" ? -line.unitPrice : line.unitPrice,
      quantity: line.quantity,
      revenueType: line.type,
      currency: CURRENCY,
      eventProperties: {
        order_id: line.orderId,
        product_name: line.product.name,
        brand: line.product.brand,
        category: categoryName(line.product.category),
      },
    },
  });
}

/** Raw push used by the Test lab for SDK commands such as flush or a new session. */
export const pushCommand = (event: string, extra: Props = {}) => push({ event, ...extra });

export const productProps = (p: Product): Props => ({
  product_id: p.id,
  product_name: p.name,
  brand: p.brand,
  category: categoryName(p.category),
  price: p.price,
  currency: CURRENCY,
});

/** The shape used inside the products array, for Amplitude cart analysis. */
export const productLine = (p: Product, quantity: number, unitPrice = p.price): Props => ({
  product_id: p.id,
  product_name: p.name,
  brand: p.brand,
  category: categoryName(p.category),
  price: unitPrice,
  quantity,
});

/** Runs once per key. Survives React strict mode, which runs effects twice in development. */
export function useTrackOnce(key: string | null, fn: () => void) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (key === null || last.current === key) return;
    last.current = key;
    fn();
  });
}
