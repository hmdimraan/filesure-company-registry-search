# Interview-Style Demo Video Plan (~7 Minutes)

> **Status:** Preparation guide for the developer to record personally and naturally in their own voice. No video has been recorded or uploaded yet.

## Recording Setup Checklist

- Open the live deployed site in Chrome: `https://filesure-company-search-jade.vercel.app`
- Keep the GitHub repository open in a second tab: `https://github.com/hmdimraan/filesure-company-registry-search`
- Clear browser URL query params back to `/` before starting.
- Have Chrome DevTools ready (or a separate window) to toggle `375x812` mobile viewport cleanly around `5:15`.
- Speak naturally from bullet points rather than reading verbatim.

---

## Timed Walkthrough Structure

### 1. `0:00–0:40` — Introduction & Project Overview (~40s)
- **On Screen:** Live production app at `https://filesure-company-search-jade.vercel.app` (initial `600` records loaded, URL clean).
- **Demonstrate:** Briefly point out the header (`FileSure · Company Registry`, `600 dataset records`) and the Dataset Overview bar (`600` companies, `424` unique names, `90` former names, `10` states, `4` statuses).
- **Key Points:**
  - Introduce yourself and FileSure Company Search—built for Indian CAs, lawyers, and compliance teams who need to identify exact legal entities fast.
  - Note upfront that it runs on the supplied 600-record fictional CIN dataset (`companies.csv`) with zero backend and sub-millisecond client-side search.

### 2. `0:40–1:30` — Problem Statement & Dataset Realities (~50s)
- **On Screen:** Stay on main view; briefly scroll through the first few rows (`Aarohan Agro Private Limited` showing `Shared name (2 entities)`).
- **Demonstrate:** Point out why naive search fails on this dataset.
- **Key Points:**
  - Out of 600 records, there are only 424 unique current names—132 names are shared across 308 records.
  - 8 pairs even share the exact same name, state, AND status—so CIN, incorporation date, and paid-up capital are essential differentiators.
  - 90 records have a historical `old_name` (often abbreviated like `Pvt Ltd`), and 30 of those match another company's current `name`.

### 3. `1:30–3:30` — Core Search, Typo Tolerance, Former Names, CIN & Duplicates (~2m)
- **On Screen:** Search bar, sample chips, results table, and URL bar.
- **Demonstrate (live clicks/typing):**
  1. **Duplicate Distinction:** Click `Devgiri Chemicals` -> show all `6` results (`5` distinct `Devgiri Chemicals Private Limited` CINs across Gujarat, Maharashtra, Tamil Nadu, Uttar Pradesh + `1` historical match `Lotusfield Chemicals (India) Limited` whose `old_name` is `Devgiri Chemicals Limited`, ranked strictly below current names).
  2. **Historical Name Search:** Click `Everline Foods Pvt Ltd` -> show `Quillon Agro India Private Limited` with `Previously: Everline Foods Pvt Ltd` and `Exact Former Name` badge; explain `Pvt Ltd` <-> `Private Limited` normalization.
  3. **Typo Tolerance:** Click `Vasundhra Chemicls` -> show `5` `Vasundhra Chemicals Private Limited` results with `Typo-Tolerant Match`, explaining bounded Damerau-Levenshtein matching on core words while ignoring noisy 1–2 char tokens.
  4. **CIN Search & Copy:** Search `U63241UP2023PTC100000` (`Exact CIN`), then clear and search fragment `100685` (`CIN Fragment`), then click the Copy CIN icon to show `"Copied"` confirmation.
  5. **Same Name + State + Status Collision:** Search `Manthan Logistics`, filter `Telangana` + `Active` -> show both distinct companies (`1997` vs `2000`, different CINs & capitals).

### 4. `3:30–4:30` — Filters, Sorting, Pagination & Zero-Result Recovery (~1m)
- **On Screen:** Left filter sidebar, active filter chips, sort dropdown, pagination, and zero-result conflict card.
- **Demonstrate:**
  - Clear search; toggle `Delhi` (`70`) + `Active` (`42`), point out live cross-filtered facet counts and removable chips.
  - Sort by `Capital (High–Low)` (`₹4.99 Cr` / `₹4,99,00,000` first) and advance to Page 2 (`26–50`).
  - Trigger filter conflict: search `Devgiri Chemicals` with `Kerala` checked -> show `"Your active filters hid 6 companies..."` + click `Clear filters (6 available)` to recover in one click.

### 5. `4:30–5:15` — Secure CSV Export (~45s)
- **On Screen:** `Export CSV (6)` button and downloaded CSV file opened in a plain text editor (or VS Code).
- **Demonstrate:**
  - With `Devgiri Chemicals` active (`6` results), click `Export CSV (6)` and open the downloaded `filesure-companies-filtered-YYYY-MM-DD.csv`.
  - Also show that clearing to `zzzzqqqqxxxx` (`0` results) disables `Export CSV (0)`.
- **Key Points:**
  - Exports only the currently matched/filtered set with exact 7-column schema and integer INR values, RFC 4180 quoting, UTF-8 BOM for Excel, and formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` including leading whitespace).

### 6. `5:15–6:00` — Mobile Responsiveness & Accessibility (~45s)
- **On Screen:** Chrome DevTools Device Toolbar at `375x812`.
- **Demonstrate:**
  - Reset filters to browse at `375x812`: show single-column stacked cards with zero horizontal overflow and `44px` touch targets.
  - Open the `Filters` drawer (`role="dialog"`), select a state (`Delhi`), point out live `"Show 70 results"` CTA, and close it.
  - Briefly mention keyboard shortcuts (`/` to focus search, `Esc` to clear) and `aria-live="polite"` announcements.

### 7. `6:00–6:40` — Architecture, Testing & AI-Assisted Engineering (~40s)
- **On Screen:** GitHub repository tab (`https://github.com/hmdimraan/filesure-company-registry-search`), briefly showing `src/lib/`, `src/__tests__/`, and `docs/AI_DEVELOPMENT_PROCESS.md`.
- **Demonstrate / Explain:**
  - Pure TypeScript engine (`normalize.ts`, `fuzzy.ts`, `search.ts`, `csv.ts`) separated from React UI + URL state (`useUrlState.ts`).
  - `64` automated tests across `6` Vitest suites (including exhaustive checks across all `424` unique names, `90` `old_name`s, and `30` collisions) plus real headless Chrome QA across `6` viewports that caught and fixed tablet table clipping and a stale export label.
  - How AI was steered through gated phases (`0–6`) with strict dataset checksum verification (`prepare-data.mjs`).

### 8. `6:40–7:00` — Deployment & Wrap-Up (~20s)
- **On Screen:** Back on live Vercel URL (`https://filesure-company-search-jade.vercel.app`).
- **Key Points:**
  - Static Vite build deployed on Vercel with `vercel.json` SPA rewrites, zero runtime backend cost, and full repository + exported AI transcripts available on GitHub.
  - Thank the reviewer and conclude.
