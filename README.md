# ShopSense — AI-Powered Inventory & Hyperlocal Promo Assistant

**ShopSense** transforms daily shop inventory for independent local businesses (neighborhood grocery stores, bakeries, pharmacies, and boutiques) into **automated stock triage**, **1-click supplier restock orders**, and **ready-to-share neighborhood promotions** (WhatsApp broadcasts & printable in-store displays).

Repository: `https://github.com/abhijeetdubey22/shopsense.git`

## Key Features
- **Zero-Friction Daily Inventory Input**:
  - 1-click realistic shop presets (*Neighborhood Grocery*, *Artisan Bakery*, *Local Pharmacy*, *Local Boutique*).
  - Quick-add SKU form with **Zod** validation.
  - CSV upload / paste-from-spreadsheet import with row-level validation and CSV formula-injection neutralization.
- **Automated Stock Triage Engine** (`src/lib/triage.ts`):
  - Classifies every SKU into **Expiring Soon**, **Dead / Overstock**, **Stockout Risk**, or **Healthy**.
  - Computes urgency scores, days-of-supply, suggested clearance discounts, 7-day reorder quantities, revenue at risk, and recoverable value.
- **Hyperlocal Promo Studio** (`src/lib/promo.ts` & `/api/promo`):
  - Generates ready-to-copy **WhatsApp Broadcasts** in **English** or **Hinglish** (with direct `wa.me` share links).
  - Generates high-contrast, print-ready **In-Store Display Posters** (`@media print` support).
  - Suggests smart counter bundles pairing slow-moving/near-expiry stock with fast-moving anchor items.
  - Supports optional server-side Google Gemini (`GEMINI_API_KEY`) enhancement with a deterministic smart-template fallback so it works out-of-the-box without external keys.
- **1-Click Supplier Reorder List**:
  - Automatically compiles all **Stockout Risk** items with recommended 7-day reorder quantities into a distributor-ready WhatsApp restock message.

## Security, Efficiency & Accessibility
- **Security**: Strict Zod validation on all inputs and API routes, CSV formula-injection protection (`sanitizeCsvCell`), zero hardcoded secrets, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Accessibility**: Semantic HTML landmarks, skip-to-content link, `aria-pressed` / `aria-selected` / `aria-live` states, keyboard-accessible modal (`Escape` to close), visible focus rings, and WCAG AA+ contrast.
- **Testing**: 17 unit and component tests using Vitest and React Testing Library (`src/__tests__/`).

## Getting Started

```bash
git clone https://github.com/abhijeetdubey22/shopsense.git
cd shopsense
npm install
npm run dev
```

### Verification Commands
```bash
npm test        # Run Vitest unit & component tests (17/17 passing)
npm run typecheck
npm run lint
npm run build
```
