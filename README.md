# Kerbline: a car parts store for testing Amplitude through GTM

A Next.js demo store with a home page, product list, product page, cart, checkout, delivery, payment, order confirmation, and orders you can cancel or refund. The site only writes to the `dataLayer`. Google Tag Manager loads Amplitude and sends the events.

Nothing is sold, no payment is taken, and there is no database. The cart, account and orders are saved in the visitor's own browser.

## Quick start

You need Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. The store works without GTM. To connect it:

1. In GTM, open **Admin > Import Container** and choose `gtm/kerbline-gtm-container.json`.
2. In **Variables**, put your key in `CONST - Amplitude API Key`.
3. Put your container ID in `.env.local` as `NEXT_PUBLIC_GTM_ID`, then restart `npm run dev`.
4. Open `/test-lab` on the site. It says whether GTM is set up, and has a button for each Amplitude feature.

## Deploy

Push this folder to GitHub, import the repository in Vercel, add `NEXT_PUBLIC_GTM_ID` under Environment Variables, and deploy. The value is built into the site, so redeploy after you change it.

If the site shows Vercel's own `404 NOT_FOUND` page, check **Settings > Build and Deployment**: Root Directory must be the folder that contains `package.json`, and Framework Preset must be Next.js. Then redeploy.

## Where things are

| Path | What it is |
| --- | --- |
| `lib/tracking.ts` | The only file that writes to the `dataLayer` |
| `lib/orders.ts` | Order, cancellation, refund and revenue events |
| `lib/catalog.ts`, `lib/config.ts` | Products, cars, currency, delivery, promo codes, test cards |
| `lib/useExperiment.ts` | Reads a Feature Experiment variant |
| `app/test-lab` | One button per Amplitude feature |
| `gtm/kerbline-gtm-container.json` | GTM container: 20 tags, 16 triggers, 22 variables |
| `scripts/seed-amplitude.mjs` | Sends 30 days of made-up shoppers to a test project |
| `tests/tracking` | Browser test of the full journey, with Amplitude's servers replaced by local ones |

## dataLayer format

Every behavioural event looks like this. A reset push goes before each one, because GTM otherwise merges old values into new events.

```js
dataLayer.push({
  event: "eventTracker",
  event_name: "Product Added",
  event_properties: { product_id: "KB-1001", price: 285, quantity: 2 },
});
```

## Sample data for charts

```bash
npm run seed -- --key YOUR_TEST_PROJECT_KEY --dry-run
npm run seed -- --key YOUR_TEST_PROJECT_KEY          # add --eu for an EU project
```

Use a test project. Every seeded user has the user property `is_synthetic = true`.

## Check the tracking

```bash
cd tests/tracking
npm install
npx playwright install chromium
npm test
```

This runs the exported container with a small GTM simulator and Amplitude's own published GTM code. It does not contact Google or Amplitude.

## Third-party code

The container includes Amplitude's official GTM template, unchanged, from https://github.com/amplitude/amplitude-browser-sdk-gtm-template (Apache License 2.0, copy in `gtm/AMPLITUDE-TEMPLATE-LICENSE`).
