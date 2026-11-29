# ShopSense — Execution Roadmap

- **Phase 1: Project Scaffold & Security Config**
  - Initialize Next.js (App Router, TypeScript, Tailwind CSS), Vitest, Zod, Lucide icons.
  - Configure `.gitignore`, `.env.example`, `next.config.ts` security headers.
- **Phase 2: Core Domain Engines (`src/lib/`)**
  - `schemas.ts`: Zod schemas for SKUs, CSV rows, and promo requests.
  - `triage.ts`: Automated stock triage, urgency scoring, and recovery math.
  - `csv.ts`: Safe CSV parser with formula-injection protection.
  - `promo.ts`: WhatsApp & In-Store Display generator (+ optional Gemini API support).
  - `presets.ts`: Sample inventories for Grocery, Bakery, Pharmacy, Boutique.
- **Phase 3: API Routes & Accessible UI**
  - `/api/triage` and `/api/promo` endpoints.
  - Accessible Dashboard, KPI Cards, Inventory Input (Presets/CSV/Form), Triage Table, and Promo Studio + Printable Poster.
- **Phase 4: Testing & Final Verification**
  - Unit & component tests in `src/__tests__/`.
  - Run `npm test`, `npm run lint`, `npm run build`, and verify git single-branch + `< 10 MB` repo size.
