# FileSure Company Search

A fast, accessible, responsive Indian corporate registry search application built for legal, compliance, CA, and business professionals to quickly identify exact registered corporate entities—including companies sharing identical names or historical names.

**Live Production URL:** https://filesure-company-search-jade.vercel.app  
**Hosting Platform:** Vercel (Vite static production deployment)  
**GitHub Repository:** https://github.com/hmdimraan/filesure-company-registry-search

---

## Problem Statement

Corporate registry searches frequently fail when users encounter companies sharing identical registered names across states or statuses, search using a former name (`Pvt Ltd` vs `Private Limited`), make minor typing/transposition errors, or only know a partial CIN. FileSure Company Search solves this over the supplied 600-record dataset without collapsing duplicate-name entities or losing financial precision.

---

## Key Features & Search Capabilities

- **Current Company Name Search:** Exact, prefix, phrase, and multi-token search across all 600 records (`424` unique current names). Normalizes `(India)` and `India` equivalently (`7` dataset pairs) and treats `Pvt`, `Pvt.`, `Ltd`, `Ltd.`, `Pvt Ltd`, and `Private Limited` equivalently without altering displayed records.
- **Previous Company Name Search:** Indexes all `90` non-empty `old_name` records, displays explicit `Previously: <old_name>` badges, and ranks current-name evidence strictly above historical `old_name` evidence across all `30` cross-name collisions.
- **Typo Tolerance:** Bounded Damerau-Levenshtein (Optimal String Alignment) token matching handles adjacent character transpositions and misspellings (e.g., `Vasundhra Chemicls` -> `Vasundhra Chemicals Private Limited`), while weighting core brand tokens above generic legal suffix terms and preventing noisy 1–2 character fuzzy matches.
- **CIN Exact & Fragment Search:** Matches 21-character Indian CINs (`company_number`) by exact identifier, prefix (`U63241UP`), meaningful fragment (`100685`), and bounded CIN-like typos (`<= 2` edits).
- **Duplicate-Company Distinction:** Never deduplicates or merges companies sharing a name (`132` duplicate-name groups covering `308` records, including `5` distinct `Devgiri Chemicals Private Limited` entities and `8` pairs sharing identical `(name, state, status)` such as `Manthan Logistics Private Limited` in `Telangana` / `Active`). Every record remains keyed by `company_number` with visible CIN + copy button, incorporation date, status badge, state, and exact + Lakh/Crore INR capital.
- **State & Registration Status Filters:** Multi-select filters across all `10` Indian states and `4` statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) with cross-filtered live facet counts, removable filter chips, and an accessible mobile filter drawer.
- **Sorting, Pagination & URL Sync:** Deterministic sorting (`Relevance`, `Name A–Z`, `Incorporated Newest/Oldest`, `Capital High–Low`), pagination (`25` / `50` / `100` rows), and full `URLSearchParams` synchronization supporting Back/Forward navigation and shareable links.
- **Zero-Result Diagnostics & Recovery:** Distinguishes filter conflicts (surfacing hidden match counts and one-click `Clear filters`) from misspellings (grounded dataset suggestions) and short/unmatched queries.
- **Secure CSV Export:** Exports all `600` records when unfiltered or exactly the matching/filtered subset in RFC 4180 format with UTF-8 BOM, exact 7-column header, exact integer `paid_up_capital_inr`, and spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` including leading whitespace/control characters).
- **Responsive & Accessible (WCAG 2.1 AA target):** Single-column mobile cards (`375px` / `390px`), 2-column tablet/small-desktop cards (`768px` / `1024px`), high-density desktop table (`1280px+`), keyboard shortcuts (`/` to focus, `Esc` to clear), `aria-live="polite"` status announcements, icon+label status badges, and `prefers-reduced-motion` support.

---

## Screenshots

### Desktop (`1440x900`) — Registry Overview & High-Density Table
![FileSure Company Search Desktop](docs/screenshots/01-desktop-1440x900.png)

### Duplicate-Name & Historical-Name Disambiguation (`Devgiri Chemicals`)
![Devgiri Chemicals Search Results](docs/screenshots/06-desktop-search-devgiri.png)

### Zero-Result Filter Conflict Diagnostics
![Zero-Result Filter Conflict Recovery](docs/screenshots/07-desktop-zero-result-conflict.png)

### Mobile (`375x812`) — Zero-Overflow Stacked Cards
![FileSure Company Search Mobile](docs/screenshots/04-mobile-375x812.png)

---

## Technology Stack

- **Frontend:** React `19.3.1`, TypeScript `5.9.3` (strict mode), Vite `6.4.6`
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite` `4.3.5`), Lucide React `0.475.0`
- **Testing:** Vitest `3.2.7`, React Testing Library `16.3.3`, `@testing-library/user-event` `14.6.15`, `jsdom` `26.1.0`
- **Deployment:** Vercel static hosting (`vercel.json`)

---

## Dataset Structure & Validation (`companies.csv`)

The supplied assignment dataset at `companies.csv` (`61,117` bytes, `SHA-256: FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`) is preserved byte-for-byte. At build time, `scripts/prepare-data.mjs` validates all 600 rows and deterministically emits `src/data/companies.generated.json`:

| Column | Type | Verified Dataset Characteristics |
|---|---|---|
| `company_number` | `string` | `600` unique 21-char Indian CINs matching `^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$` |
| `name` | `string` | Current registered company name (`424` unique names; `132` shared-name groups) |
| `old_name` | `string` | Optional previous name (`90` non-empty records, `510` empty strings `""`) |
| `state` | `CompanyState` | `10` states (`Delhi`, `Gujarat`, `Karnataka`, `Kerala`, `Maharashtra`, `Rajasthan`, `Tamil Nadu`, `Telangana`, `Uttar Pradesh`, `West Bengal`) |
| `incorporated` | `string` | Valid ISO `YYYY-MM-DD` dates (`1985-01-05` to `2024-12-17`) |
| `status` | `CompanyStatus` | `4` statuses (`Active`: 339, `Amalgamated`: 91, `Strike Off`: 85, `Under Liquidation`: 85) |
| `paid_up_capital_inr` | `number` | Positive safe integers in INR (`₹2,00,000` to `₹4,99,00,000`) |

---

## Local Installation & Execution

```bash
npm install
npm run prepare:data
npm run dev
```

Available scripts:

| Command | Description |
|---|---|
| `npm run prepare:data` | Validates `companies.csv` and generates `src/data/companies.generated.json` |
| `npm run dev` | Runs data preparation and starts the Vite dev server |
| `npm run build` | Runs data preparation and builds production bundle in `dist/` |
| `npm run preview` | Serves the production build locally for inspection |
| `npm test` | Runs all 6 Vitest test suites (`65` tests) |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run typecheck` | Runs strict TypeScript type checking (`tsc --noEmit`) |

---

## Testing & Verification Results

All automated suites pass (`6` test files, `65` tests):
- `src/__tests__/dataset.test.ts` (`9` tests): CSV-to-JSON parity, 600 unique CINs, 424 unique names, 90 `old_name` rows, 132 duplicate groups, and INR/date formatters.
- `src/__tests__/normalize.test.ts` (`9` tests): Text normalization, `Pvt Ltd`/`Private Limited` equivalence, `(India)`/`India` equivalence, and CIN string normalization.
- `src/__tests__/fuzzy.test.ts` (`10` tests): Bounded Damerau-Levenshtein transpositions, edit-distance scaling, short-token noise prevention, and CIN matching.
- `src/__tests__/search.test.ts` (`16` tests): Exhaustive 424-name and 90-old-name searches, 30 cross-name collision ranking checks, 8 `(name, state, status)` collisions, facets, sorting, and zero-result diagnostics.
- `src/__tests__/csv.test.ts` (`6` tests): Exact 7-column RFC 4180 serialization, duplicate-name preservation, and formula-injection neutralization.
- `src/__tests__/App.test.tsx` (`15` tests): End-to-end UI, search, filters, URL state, Back/Forward, pagination, CSV export, copy CIN, mobile drawer focus/close, and keyboard accessibility.

---

## Architecture & Project Structure

```text
filesure-company-search/
├── companies.csv                  # Canonical supplied dataset (untouched)
├── ai-chats/                      # Genuine Antigravity session exports & index
├── docs/
│   ├── AI_DEVELOPMENT_PROCESS.md  # Phase-gated AI engineering workflow
│   ├── AI_STEERING_EVIDENCE.md    # Evidence matrix & strict defect/steering log
│   ├── DEMO_VIDEO_PLAN.md         # 7-minute interview walkthrough guide
│   └── screenshots/               # Selected genuine Chrome QA screenshots
├── scripts/prepare-data.mjs       # Build-time CSV validation & JSON generator
├── vercel.json                    # Vercel SPA rewrite & Vite build settings
└── src/
    ├── App.tsx                    # Root layout, ErrorBoundary, live announcements
    ├── index.css                  # Tailwind CSS v4 & FileSure design tokens
    ├── types/company.ts           # Strict TypeScript domain contracts
    ├── data/companies.generated.json
    ├── lib/
    │   ├── normalize.ts           # Text, legal abbreviation & CIN normalization
    │   ├── fuzzy.ts               # Bounded Damerau-Levenshtein & CIN matcher
    │   ├── search.ts              # Index, ranking, facets, sort & diagnostics
    │   ├── csv.ts                 # RFC 4180 + formula-safe CSV exporter
    │   └── format.ts              # Indian INR Lakh/Crore & UTC date formatters
    ├── hooks/
    │   ├── useUrlState.ts         # URLSearchParams sync & debounced query
    │   └── useCompanySearch.ts    # Memoized search & pagination
    ├── components/                # Modular UI components
    └── __tests__/                 # Unit & integration test suites
```

---

## AI Development Evidence & Demo Preparation

- **AI Development Process:** [docs/AI_DEVELOPMENT_PROCESS.md](docs/AI_DEVELOPMENT_PROCESS.md)
- **AI Steering Evidence & Defect Log:** [docs/AI_STEERING_EVIDENCE.md](docs/AI_STEERING_EVIDENCE.md)
- **Genuine AI Conversation Transcripts:** [ai-chats/INDEX.md](ai-chats/INDEX.md) (verbatim exports from Antigravity session `a3d63804-3839-4817-90a2-5eda951ba244`; external share links pending manual generation in Antigravity UI)
- **Demo Video Walkthrough Guide:** [docs/DEMO_VIDEO_PLAN.md](docs/DEMO_VIDEO_PLAN.md) (7-minute recording guide; video recording/upload pending)

---

## Known Limitations

- The dataset (`companies.csv`) is the supplied assignment dataset containing 600 fictional corporate records; it is not connected to live Ministry of Corporate Affairs (MCA) APIs and makes no live verification claims.
- All `company_number` identifiers in the supplied dataset are Indian CINs (`U...PTC...` and `U...PLC...`); LLP / LLPIN records are not present.
- `Inter` and `JetBrains Mono` fonts load from Google Fonts when online and fall back cleanly to system sans/monospace fonts when offline.
