/**
 * Fills an Amplitude TEST project with 30 days of made-up shoppers, so retention,
 * funnels, cohorts and lifetime value have something to show on day one.
 *
 * This goes straight to Amplitude's Batch API, not through GTM. Every seeded user has
 * the user property is_synthetic = true, so you can filter them out of your own tests.
 * Do not run it against a production project: events cannot easily be taken back.
 *
 *   node scripts/seed-amplitude.mjs --key YOUR_API_KEY --dry-run
 *   node scripts/seed-amplitude.mjs --key YOUR_API_KEY
 *   node scripts/seed-amplitude.mjs --key YOUR_API_KEY --eu --users 500
 */
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const KEY = option("key", process.env.AMPLITUDE_API_KEY);
const USERS = Number(option("users", 300));
const DRY = args.includes("--dry-run");
const URL_ = option("url", args.includes("--eu") ? "https://api.eu.amplitude.com/batch" : "https://api2.amplitude.com/batch");
const DAYS = 30;

if (!KEY && !DRY) {
  console.error("Add your test project's key: node scripts/seed-amplitude.mjs --key YOUR_API_KEY");
  process.exit(1);
}
if (!Number.isInteger(USERS) || USERS < 1 || USERS > 5000) {
  console.error("--users must be a whole number from 1 to 5000");
  process.exit(1);
}

// A fixed seed gives the same shoppers each time.
let seed = 20260101;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const chance = (p) => random() < p;
const pick = (list) => list[Math.floor(random() * list.length)];
const round2 = (n) => Math.round(n * 100) / 100;

const PRODUCTS = [
  ["KB-1001", "Ceramic front brake pads", "Halden", "Brakes", 285],
  ["KB-1003", "DOT 4 brake fluid, 1 litre", "Halden", "Brakes", 48],
  ["KB-2001", "5W-30 synthetic engine oil, 5 litres", "Ostra", "Engine and service", 165],
  ["KB-2002", "Spin-on oil filter", "Ostra", "Engine and service", 39],
  ["KB-3001", "H7 LED headlight bulbs, pair", "Brightwell", "Lighting", 210],
  ["KB-4002", "All-terrain tyre 265/70 R17", "Veldt", "Wheels and tyres", 595],
  ["KB-5001", "Deep-tray floor mats, set of 4", "Tarn", "Interior", 230],
  ["KB-6002", "Front and rear dash camera", "Corrigan", "Electrical", 540],
].map(([product_id, product_name, brand, category, price]) => ({ product_id, product_name, brand, category, price }));
const CARS = [["Nissan", "Patrol"], ["Toyota", "Land Cruiser"], ["Toyota", "Camry"], ["Honda", "Civic"], ["Kia", "Sportage"]];
const SOURCES = [["google", "cpc"], ["google", "organic"], ["instagram", "paid_social"], ["newsletter", "email"], [null, null]];

const events = [];
const now = Date.now();
const DAY = 86400000;

for (let u = 0; u < USERS; u++) {
  const [make, model] = pick(CARS);
  const [source, medium] = pick(SOURCES);
  const workshop = chance(0.15);
  const user = {
    user_id: `kb_seed_${String(u).padStart(5, "0")}`,
    device_id: `seed-device-${String(u).padStart(5, "0")}`,
    platform: "Web",
    country: "United Arab Emirates",
    language: pick(["en-AE", "ar-AE"]),
  };
  const props = {
    is_synthetic: true,
    account_type: workshop ? "workshop" : "personal",
    vehicle_make: make,
    vehicle_model: model,
    vehicle_year: 2016 + Math.floor(random() * 10),
    ...(source ? { utm_source: source, utm_medium: medium } : {}),
  };
  const first = random() * (DAYS - 1);
  const returnRate = workshop ? 0.32 : 0.14;

  for (let d = first; d < DAYS; d += 1) {
    if (d !== first && !chance(returnRate)) continue;
    let time = now - (DAYS - d) * DAY + Math.floor(random() * 3 * 3600000);
    if (time > now - 60000) break;
    const session = time;
    let n = 0;
    const send = (event_type, event_properties = {}) => {
      time += 4000 + Math.floor(random() * 60000);
      events.push({ ...user, event_type, time: Math.min(time, now), session_id: session, insert_id: `${user.user_id}-${session}-${n++}`, event_properties, user_properties: props });
    };

    send("session_start");
    send("Product List Viewed", { page_type: "plp", list_name: "All parts", category: "All", result_count: 18 });
    const cart = [];
    for (let i = 0, views = 1 + Math.floor(random() * 4); i < views; i++) {
      const p = pick(PRODUCTS);
      send("Product Viewed", { page_type: "pdp", ...p, currency: "AED" });
      if (chance(workshop ? 0.5 : 0.34) && !cart.some((l) => l.product_id === p.product_id)) {
        const quantity = workshop ? 1 + Math.floor(random() * 4) : 1;
        cart.push({ ...p, quantity });
        send("Product Added", { page_type: "pdp", ...p, currency: "AED", quantity, line_value: p.price * quantity });
      }
    }
    if (!cart.length || !chance(0.75)) continue;
    const value = round2(cart.reduce((s, l) => s + l.price * l.quantity, 0));
    const cartProps = { cart_value: value, currency: "AED", item_count: cart.reduce((s, l) => s + l.quantity, 0), promo_code: "none", categories: [...new Set(cart.map((l) => l.category))], products: cart };
    send("Cart Viewed", { page_type: "cart", ...cartProps });
    if (!chance(0.72)) continue;
    send("Checkout Started", { page_type: "cart", ...cartProps });
    if (!chance(0.82)) continue;
    send("Checkout Details Submitted", { page_type: "checkout_details", ...cartProps });
    if (!chance(0.88)) continue;
    const shipping_method = pick(["standard", "standard", "express", "workshop_fitting"]);
    const shipping_cost = { standard: value >= 300 ? 0 : 20, express: 45, workshop_fitting: 150 }[shipping_method];
    send("Shipping Method Submitted", { page_type: "checkout_shipping", ...cartProps, shipping_method, shipping_cost });
    if (!chance(0.9)) continue;
    const payment_method = pick(["card", "card", "instalments", "cash_on_delivery"]);
    const order_total = round2(value + shipping_cost);
    send("Payment Submitted", { page_type: "checkout_payment", ...cartProps, payment_method, order_total });
    if (payment_method !== "cash_on_delivery" && chance(0.08)) {
      send("Payment Failed", { page_type: "checkout_payment", ...cartProps, payment_method, order_total, reason: "card_declined" });
      continue;
    }
    const order_id = `KL-SEED-${user.user_id.slice(-5)}-${Math.floor(d)}`;
    send("Order Completed", { page_type: "order_confirmation", order_id, order_total, merchandise_value: value, shipping_cost, discount: 0, currency: "AED", item_count: cartProps.item_count, promo_code: "none", shipping_method, payment_method, categories: cartProps.categories, products: cart });
    const money = (l, sign, type) => send("revenue_amount", { order_id, product_name: l.product_name, brand: l.brand, category: l.category, $productId: l.product_id, $quantity: l.quantity, $price: sign * l.price, $revenueType: type, $currency: "AED", $revenue: round2(sign * l.price * l.quantity) });
    cart.forEach((l) => money(l, 1, "purchase"));
    if (chance(0.07)) {
      send("Order Cancelled", { page_type: "order_detail", order_id, reason: pick(["Ordered by mistake", "Delivery takes too long"]), refund_type: "full", refund_amount: payment_method === "cash_on_delivery" ? 0 : order_total, merchandise_value: value, currency: "AED", products: cart });
      cart.forEach((l) => money(l, -1, "refund"));
    }
  }
}

const counts = {};
events.forEach((e) => { counts[e.event_type] = (counts[e.event_type] ?? 0) + 1; });
console.table(counts);
console.log(`${events.length} events from ${USERS} made-up shoppers over ${DAYS} days.`);
if (DRY) {
  console.log("Dry run: nothing was sent.");
  process.exit(0);
}

const SIZE = 500;
for (let i = 0; i < events.length; i += SIZE) {
  const res = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ api_key: KEY, events: events.slice(i, i + SIZE) }) });
  if (!res.ok) {
    console.error(`\nAmplitude answered ${res.status}: ${await res.text()}`);
    console.error("Check the API key, and add --eu if your project is in the EU.");
    process.exit(1);
  }
  process.stdout.write(`\rSent ${Math.min(i + SIZE, events.length)} of ${events.length}`);
  await new Promise((r) => setTimeout(r, 400));
}
console.log("\nDone. The events can take a few minutes to appear in charts.");
