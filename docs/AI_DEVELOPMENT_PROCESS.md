# AI-Assisted Development Process

This document summarizes how AI assistance was directed, reviewed, verified, and constrained throughout the FileSure Company Search assignment.

---

## 1. Phase-Gated Steering Model

Rather than generating the entire application in a single unconstrained prompt, development was strictly partitioned into gated phases requiring explicit developer review and approval between stages:

- **Phase 0 (Reconnaissance Only):** Inspected the workspace and audited `companies.csv` with read-only Node scripts before any code or dependencies were added. Identified critical dataset edge cases that shaped the architecture: `132` duplicate-name groups (`308` records), `30` `old_name` values matching another company's current `name`, `7` `(India)` vs `India` pairs, `35` abbreviated `Pvt Ltd` entries in `old_name`, and `8` pairs colliding on `(name, state, status)`.
- **Phase 1 (Foundation & Data Pipeline):** Scaffolded React 19, TypeScript strict mode, Vite, Tailwind CSS v4, Vitest, `scripts/prepare-data.mjs`, `src/types/company.ts`, and `src/lib/format.ts`, explicitly deferring search and UI code until parity tests passed.
- **Phase 2 (Pure Domain Logic):** Implemented and unit-tested `normalize.ts`, `fuzzy.ts`, `search.ts`, and `csv.ts` independently of React components.
- **Phase 3 (Responsive & Accessible UI):** Built modular UI components and hooks (`useUrlState`, `useCompanySearch`) integrated directly with the Phase 2 engine without duplicating logic.
- **Phase 4 (Real-Browser QA):** Verified the production build in real headless Google Chrome across 6 viewports and 18 flows, fixing confirmed defects before publication.
- **Phase 5 (GitHub & Deployment):** Audited hygiene/secrets, deployed to Vercel, verified the live URL in Chrome, created the public GitHub repository via the official `gh` CLI plugin, and pushed `main`.

At each phase boundary, the developer reviewed deliverables, test outputs, and scope boundaries before authorizing the next phase.

---

## 2. Preserving Dataset Integrity

- `companies.csv` (`61,117` bytes) remained untouched throughout all phases, verified repeatedly by SHA-256 checksum (`FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`).
- `scripts/prepare-data.mjs` parses RFC 4180 CSV strictly, validates all 7 columns, CIN syntax (`^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$`), UTC calendar dates, positive safe-integer INR capital, 10 allowed states, and 4 allowed statuses—failing loudly on anomalies rather than repairing or dropping rows.
- `src/__tests__/dataset.test.ts` independently re-parses `companies.csv` and asserts field-for-field parity against `src/data/companies.generated.json` on every test run.

---

## 3. Automated Testing & Iterative Defect Discovery

Across Phases 1–4, automated testing scaled to **64 passing tests across 6 suites**:
- **Dataset-driven verification (`search.test.ts`):** Queries all `424` unique current names, all `90` `old_name` records, all `30` cross-name collision rankings, all `7` `(India)` pairs, and all `8` `(name, state, status)` collision pairs.
- **Catching subtle assumptions:** During Phase 2 testing, searching `Devgiri Chemicals Private Limited` returned `6` records instead of the initially asserted `5`—because `U79601GJ1996PLC163431` (`Lotusfield Chemicals (India) Limited`) legitimately matched via its historical `old_name` (`Devgiri Chemicals Limited`), ranked strictly 6th behind the 5 current-name entities.
- **Integration testing (`App.test.tsx`):** Verified end-to-end interactions in jsdom with React Testing Library and `userEvent` without mocking out the search engine.

---

## 4. Real-Browser QA & Concrete Defect Fixes

Automated jsdom tests cannot detect CSS layout clipping, favicon 404s, or browser clipboard gesture constraints. During Phase 4 real-browser inspection in headless Google Chrome (`1440x900`, `1280x800`, `1024x768`, `768x1024`, `375x812`, `390x844`):

1. **Responsive Table Clipping (`768x1024` & `1024x768`):** Screenshots revealed the 6-column table overflowed its container (`tableRight > innerWidth`), clipping `Incorporated` and hiding `Paid-up Capital`. Resolved by transitioning from single-column cards (`< 768px`) to 2-column card grids (`768px–1279px`) and the 6-column table at `xl:` (`>= 1280px`), plus keeping CIN and Copy inline (`flex-nowrap`).
2. **Stale Export Confirmation:** Screenshot `07-desktop-zero-result-conflict.png` initially showed `"Exported (6)"` on a disabled zero-result button within 2.4s of an export. Cleared `exportedCount` when `records` changes and gated success state on `!disabled`, adding a regression test in `App.test.tsx`.
3. **Favicon 404 & Mobile Drawer Polish:** Eliminated a `404` on `/favicon.ico` with an inline SVG icon, removed a duplicate `"Filters"` heading inside `MobileFilterDrawer`, and increased mobile touch target heights (`>= 40px` chips, `44x44px` Copy button).

---

## 5. Production Verification

After deploying to Vercel (`https://filesure-company-search-jade.vercel.app`), the same headless Chrome verification harness ran directly against the live HTTPS URL and confirmed `0` console errors, `0` warnings, `0` failed network requests, `0` HTTP `>= 400` responses, working filtered CSV download, and clean desktop/mobile rendering.
