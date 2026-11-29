# ShopSense — AI-Powered Inventory & Hyperlocal Promo Assistant

**ShopSense** transforms daily shop inventory for independent local businesses (neighborhood grocery stores, bakeries, pharmacies, and boutiques) into **automated stock triage** and **ready-to-share neighborhood promotions** (WhatsApp broadcasts & printable in-store displays).

## Key Features
- **Zero-Friction Daily Inventory Input**:
  - 1-click realistic shop presets (*Neighborhood Grocery*, *Artisan Bakery*, *Local Pharmacy*, *Local Boutique*).
  - Quick-add SKU form with **Zod** validation.
  - CSV upload / paste-from-spreadsheet import with row-level validation and CSV formula-injection neutralization.
- **Automated Stock Triage Engine** (`src/lib/triage.ts`):
  - Classifies every SKU into **Expiring Soon**, **Dead / Overstock**, **Stockout Risk**, or **Healthy**.
  - Computes urgency scores, days-of-supply, suggested clearance discounts, reorder quantities, revenue at risk, and recoverable value.
- **Hyperlocal Promo Studio** (`src/lib/promo.ts` & `/api/promo`):
  - Generates ready-to-copy **WhatsApp Broadcasts** (with direct `wa.me` share links).
  - Generates high-contrast, print-ready **In-Store Display Posters** (`@media print` support).
  - Suggests smart counter bundles pairing slow-moving/near-expiry stock with fast-moving anchor items.
  - Supports optional server-side Google Gemini (`GEMINI_API_KEY`) enhancement with a deterministic smart-template fallback so it works out-of-the-box without external keys.

## Security, Efficiency & Accessibility
- **Security**: Strict Zod validation on all inputs and API routes, CSV formula-injection protection (`sanitizeCsvCell`), zero hardcoded secrets, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Accessibility**: Semantic HTML landmarks, `aria-pressed` / `aria-selected` / `aria-live` states, keyboard-accessible modal (`Escape` to close), visible focus rings, and WCAG AA+ contrast.
- **Testing**: Unit and component tests using Vitest and React Testing Library (`src/__tests__/`).

## Getting Started

```bash
npm install
npm run dev
```

### Verification Commands
```bash
npm test        # Run Vitest unit & component tests
npm run typecheck
npm run lint
npm run build
```
