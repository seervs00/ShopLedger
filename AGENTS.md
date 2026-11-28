# AGENTS.md

## Stack

CommonJS Node.js application using Express 4 and body-parser. `server.js` serves the static HTML/CSS/JS UI from `public/` and mounts JSON API routers. `data/db.json` is the persistence store. Tests use Node's built-in `node:test` and `node:assert` modules.

## Module map

- `routes/customers.js` — customer listing and Khata settlement endpoints.
- `routes/orders.js` — order listing, creation, lookup, and cancellation endpoints.
- `routes/products.js` — product and active-coupon endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, validation, discount calculation, and listing.
- `lib/dates.js` — current-date formatting, date-key normalization, and fiscal-year lookup.
- `lib/inventory.js` — product lookup, sellable-stock checks, stock changes, and inventory summaries.
- `lib/invoice.js` — invoice figure calculation and printable HTML rendering.
- `lib/ledger.js` — customer balances, Khata charges/reversals, and settlements.
- `lib/orders.js` — order creation, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotals, discounts, HSN-based GST, and totals.
- `lib/reports.js` — dashboard summaries and ledger/invoice reconciliation.
- `lib/store.js` — JSON database reads, writes, structure defaults, and audit entries.
- `lib/tax.js` — GST rate resolution, slab percentages, and CGST/SGST splitting.

## Commands

- Start the app: `npm start`
- Run tests: `node --test`

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

Invoice total and GST breakdown do not match what the customer was billed.

Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
