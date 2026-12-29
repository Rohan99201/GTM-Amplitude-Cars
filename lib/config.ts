// Store-wide settings. Change currency, VAT, shipping and promo codes here.

export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "";
export const GTM_ENABLED = /^GTM-[A-Z0-9]+$/.test(GTM_ID) && GTM_ID !== "GTM-XXXXXXX";

export const STORE_NAME = "Kerbline";
export const CURRENCY = "AED";
/** Prices include VAT, so VAT is shown as a share of the total rather than added on top. */
export const VAT_RATE = 0.05;
export const FREE_DELIVERY_FROM = 300;

export type ShippingMethodId = "standard" | "express" | "workshop_fitting";

export const SHIPPING_METHODS: {
  id: ShippingMethodId;
  name: string;
  detail: string;
  price: number;
}[] = [
  { id: "standard", name: "Standard delivery", detail: "2 to 4 working days", price: 20 },
  { id: "express", name: "Express delivery", detail: "Next working day", price: 45 },
  { id: "workshop_fitting", name: "Fitted at a partner workshop", detail: "We deliver to the workshop and they fit it, 3 to 5 working days", price: 150 },
];

export type PaymentMethodId = "card" | "instalments" | "cash_on_delivery";

export const PAYMENT_METHODS: { id: PaymentMethodId; name: string; detail: string }[] = [
  { id: "card", name: "Card", detail: "Pay the full amount now" },
  { id: "instalments", name: "4 instalments", detail: "Split the total over 4 months" },
  { id: "cash_on_delivery", name: "Cash on delivery", detail: "Pay the driver when it arrives" },
];

export const PROMO_CODES: Record<string, { percentOff: number; active: boolean }> = {
  SERVICE10: { percentOff: 10, active: true },
  WINTER5: { percentOff: 5, active: false },
};

/** The only card numbers the demo accepts. They are never sent anywhere or stored. */
export const TEST_CARDS: Record<string, { outcome: "approve" | "decline" | "server_error"; label: string }> = {
  "4242424242424242": { outcome: "approve", label: "Approved" },
  "4000000000000002": { outcome: "decline", label: "Declined by the bank" },
  "4000000000000119": { outcome: "server_error", label: "Payment server error (HTTP 500)" },
};

export const EMIRATES = ["Abu Dhabi", "Ajman", "Dubai", "Fujairah", "Ras Al Khaimah", "Sharjah", "Umm Al Quwain"];

export function money(amount: number): string {
  return `${amount < 0 ? "-" : ""}${CURRENCY} ${Math.abs(amount).toLocaleString("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
