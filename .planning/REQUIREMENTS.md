# ShopSense — Requirements Specification

## Problem Statement Alignment
Independent local businesses (neighborhood grocery stores, bakeries, pharmacies, boutiques) track inventory manually, leading to dead stock, missed expiry dates, and unexpected stockouts of fast-moving items, while lacking time/tools to turn excess or near-expiry stock into neighborhood sales via WhatsApp or in-store displays.

## Functional Requirements
1. **Zero-Friction Daily Inventory Input**
   - 1-click realistic shop presets: Neighborhood Grocery, Artisan Bakery, Local Pharmacy, Boutique.
   - CSV upload / paste-from-spreadsheet import with row-level validation and sanitization.
   - Quick-add SKU form with Zod validation.
2. **Automated Stock Triage Engine**
   - Classify each SKU into: `EXPIRING_SOON`, `DEAD_STOCK`, `STOCKOUT_RISK`, or `HEALTHY`.
   - Calculate days-to-expiry, days-of-supply, suggested clearance discount %, reorder quantity, and revenue at risk / potential recovery.
   - Live KPI dashboard: Total SKUs, Revenue at Risk, Expiring Soon, Dead Stock, Stockout Alerts, Potential Recovery.
3. **Hyperlocal Promo Assistant**
   - Generate ready-to-share **WhatsApp broadcast** copy (with one-click copy and `wa.me` share link).
   - Generate **In-Store Display Poster** (print-ready, high-contrast shelf talker with deal price, savings badge, and urgency).
   - Optional Google Gemini AI enhancement via server-side `/api/promo` when `GEMINI_API_KEY` is configured, with deterministic local fallback so the app always works without external keys.
4. **Interactive Triage & Filtering**
   - Filter by triage status, search by item/category, adjust discount %, and mark items as promoted.

## Non-Functional Requirements (Hackathon Evaluation)
- **Code Quality**: Strict TypeScript, modular `src/lib/`, `src/components/`, `src/app/api/`, clean naming, docstrings.
- **Security**: Zod input validation, CSV formula injection neutralization, no hardcoded secrets, security headers.
- **Efficiency**: Lean dependencies, repo size strictly < 10 MB, single `main` branch.
- **Testing**: Vitest + React Testing Library unit & integration tests covering triage, CSV, promo, and UI.
- **Accessibility**: Semantic HTML, ARIA labels/live regions, keyboard navigation, WCAG AA+ contrast.
