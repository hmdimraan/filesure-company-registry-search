# AI Steering Evidence Matrix & Critical Evaluation

This document maps observable developer steering actions directly to the genuine Antigravity session exports (`ai-chats/`), repository commits, automated tests, and browser QA artifacts.

> **Attribution Principle:** Throughout this project, **the developer** defined phase boundaries, constraints, dataset invariants, acceptance criteria, and verification gates; **the AI assistant** proposed technical designs, authored implementation/test code under those constraints, and executed verification tools for developer review.

---

## 1. AI Steering Evidence Matrix

| Steering skill | Actual example | Original conversation | Evidence | Verification |
|---|---|---|---|---|
| **1. Phase-by-phase development with approval gates** | Developer split the build into gated phases (`Phase 0` read-only reconnaissance, `Phase 1` foundation/pipeline, `Phase 2` pure domain logic, `Phase 3` UI, `Phase 4` browser QA, `Phase 5` publication, `Phase 6–7` evidence/packaging, `Master Audit`) and explicitly forbade coding before approval. | [01-phase-0-reconnaissance.md](../ai-chats/01-phase-0-reconnaissance.md) (Step 0, 19), [02-phase-1-foundation-and-data-pipeline.md](../ai-chats/02-phase-1-foundation-and-data-pipeline.md) (Step 41) | `ai-chats/01-...` to `06-...`, commits `f4623ce` -> `c69d74c` -> `f174991` -> `239453b` | `git log --stat --oneline` shows sequential scoped progression; Phase 1 `App.tsx` had no premature search UI |
| **2. Dataset integrity verification** | Developer supplied expected stats (`600` rows, `424` unique names, `90` `old_name`, `132` duplicate groups) while instructing *"Never assume this summary is correct if the file disagrees"* and requiring byte-for-byte SHA-256 verification before and after phases. | [01-phase-0-reconnaissance.md](../ai-chats/01-phase-0-reconnaissance.md) (Step 0), [02-phase-1-foundation-and-data-pipeline.md](../ai-chats/02-phase-1-foundation-and-data-pipeline.md) (Step 41) | [scripts/prepare-data.mjs](../scripts/prepare-data.mjs), [src/__tests__/dataset.test.ts](../src/__tests__/dataset.test.ts), `companies.csv` | `Get-FileHash -Algorithm SHA256` matched `FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09` across all phases; `dataset.test.ts` (`9/9` pass) |
| **3. Search algorithm & duplicate handling constraints** | Developer prohibited merging/deduplicating companies by name, state, or status; required `company_number` as unique key, `name` ranking above `old_name` on all 30 collisions, restricted OSA honesty, and zero LLPIN fabrication. AI proposed & implemented token-weighted OSA + tiered scoring (`1000` down to `120`). | [03-phase-2-search-engine-and-csv.md](../ai-chats/03-phase-2-search-engine-and-csv.md) (Step 91), [04-phase-3-frontend-ui.md](../ai-chats/04-phase-3-frontend-ui.md) (Step 136) | [src/lib/normalize.ts](../src/lib/normalize.ts), [src/lib/fuzzy.ts](../src/lib/fuzzy.ts), [src/lib/search.ts](../src/lib/search.ts), [src/__tests__/search.test.ts](../src/__tests__/search.test.ts) | Exhaustive tests across all `424` unique names (`600` hits), `90` `old_name`s, `30` collisions, `7` `(India)` pairs, and `8` `(name, state, status)` pairs (`16/16` pass) |
| **4. `Devgiri Chemicals` assertion discrepancy** | AI initially wrote 3 tests expecting `5` results for `"Devgiri Chemicals Private Limited"`, ignoring that `U79601GJ1996PLC163431` (`Lotusfield Chemicals (India) Limited`) had `old_name: "Devgiri Chemicals Limited"`. Test failure surfaced the 6th legitimate historical match. | [03-phase-2-search-engine-and-csv.md](../ai-chats/03-phase-2-search-engine-and-csv.md) | [src/__tests__/search.test.ts](../src/__tests__/search.test.ts) | Updated assertions verify `5` current-name entities (`1–5`) strictly outrank the `6`th `old_name` match (`U79601GJ1996PLC163431`) |
| **5. Browser QA exposing responsive & UI defects** | Developer refused to accept build/jsdom success alone and mandated Phase 4 real-browser screenshot inspection across 6 viewports (`1440x900` to `375x812`). Chrome captures exposed tablet/small-desktop table clipping (`768x1024`, `1024x768`), stale `"Exported (6)"` on disabled `0`-result button, `/favicon.ico` 404, and duplicate drawer heading. | [05-phase-4-browser-qa.md](../ai-chats/05-phase-4-browser-qa.md) (Step 236) | [ResultsList.tsx](../src/components/ResultsList.tsx), [CompanyRow.tsx](../src/components/CompanyRow.tsx), [ExportButton.tsx](../src/components/ExportButton.tsx), [MobileFilterDrawer.tsx](../src/components/MobileFilterDrawer.tsx), `docs/screenshots/` | Re-inspected in headless Chrome (`tableRight <= innerWidth` across all 6 viewports, `0` HTTP errors, regression test in `App.test.tsx`) |
| **6. Fuzzy-search performance optimization** | During the Master Final Audit, running the full Vitest suite under load timed out (`17,288 ms > 15,000 ms`) on the 424-query loop due to per-call `Int32Array` allocations and CIN substring scans on non-CIN text. | Master Final Audit (`task-477` -> `239453b`) | [src/lib/fuzzy.ts](../src/lib/fuzzy.ts) (`SHARED_DP_BUFFER`, `matchCin` length/digit fast-reject), [src/__tests__/fuzzy.test.ts](../src/__tests__/fuzzy.test.ts) | Re-running full `npm test` dropped the 424-query test to `5,565 ms` under parallel load (`>3x` speedup, `65/65` pass) |
| **7. Mobile accessibility & focus-trap corrections** | Deep audit identified that `Tab` could escape the open mobile filter dialog and tablet (`768px`) pagination buttons were `36px` tall (`< 44px`). | Master Final Audit (`239453b`) | [MobileFilterDrawer.tsx](../src/components/MobileFilterDrawer.tsx), [Pagination.tsx](../src/components/Pagination.tsx), [EmptyState.tsx](../src/components/EmptyState.tsx), [App.test.tsx](../src/__tests__/App.test.tsx) | Modal `Tab`/`Shift+Tab` trap + body scroll lock + `Escape` focus return tested in `App.test.tsx` (`15/15`); Chrome measured `smallTouchTargetsCount: 0` at `768x1024`, `375x812`, `390x844` |
| **8. Re-running tests & full gates after every change** | Developer required `npm run prepare:data`, `npm test`, `npm run typecheck`, and `npm run build` after every code or test edit without skipping or relaxing assertions. | [02-phase-1-foundation-and-data-pipeline.md](../ai-chats/02-phase-1-foundation-and-data-pipeline.md) through [06-phase-5-github-and-deployment.md](../ai-chats/06-phase-5-github-and-deployment.md) | `package.json`, all 6 `src/__tests__/*.test.*` suites | All 4 gates exited `0` after commit `239453b` (`65/65` tests, `tsc` `0` errors, `vite build` clean) |
| **9. Independent verification of live Vercel deployment** | Developer prohibited assuming local `dist/` equals production and required smoke checks directly against the public URL. | [06-phase-5-github-and-deployment.md](../ai-chats/06-phase-5-github-and-deployment.md) (Step 326) | `vercel.json`, live deployment `dpl_2sQ9SGfLDo9S3nXpS6B7iVnuAKBB` | Headless Chrome ran all 18 flows + CSV download + 6 viewports against `https://filesure-company-search-jade.vercel.app/` (`0` console/network errors; `HTTP 200` on deep links) |

---

## 2. Detailed Analysis of Genuine AI Mistakes & Corrections

Only verified issues observed in the project's actual execution logs are listed below.

### Mistake 1: Tablet & Small-Desktop Table Clipping + Stale Export State (Phase 3 -> Phase 4)
- **What AI initially implemented:** In Phase 3, AI chose `md:` (`768px`) as the breakpoint switching cards into a 6-column `<table>`, and stored `exportedCount` in `ExportButton.tsx` on a 2.4-second timeout without clearing it when `records` changed.
- **Why it was wrong:** All 64 `jsdom` tests passed, hiding the visual defects. At `768x1024` and `1024x768`, 6 columns exceeded the container (`tableRight: 866 > 768`), clipping `Incorporated` and hiding `Paid-up Capital`. Meanwhile, filtering down to `0` results right after exporting left a disabled button reading `Exported (6)` instead of `Export CSV (0)`.
- **How it was detected:** Mandatory Phase 4 real headless Chrome screenshot QA (`03-tablet-768x1024.png` and `07-desktop-zero-result-conflict.png` in [05-phase-4-browser-qa.md](../ai-chats/05-phase-4-browser-qa.md)).
- **What changed:** Shifted the 6-column table breakpoint to `xl:` (`>= 1280px`) with a 2-column card grid at `768px–1279px` (`ResultsList.tsx`, `CompanyRow.tsx`), kept CIN + Copy inline (`flex-nowrap`), cleared `exportedCount` on `records` changes (`ExportButton.tsx`), and fixed `/favicon.ico` 404 + duplicate drawer heading.
- **How it was verified:** Added an `App.test.tsx` regression test asserting `Export CSV (0)` clears `Exported (6)`, and re-ran Chrome screenshots confirming `tableRight <= innerWidth` across all 6 viewports and `0` HTTP errors.

### Mistake 2: Under-Specified Test Assertion on `Devgiri Chemicals` Historical Match (Phase 2)
- **What AI initially implemented:** In `src/__tests__/search.test.ts`, AI initially asserted `toHaveLength(5)` when searching `"Devgiri Chemicals Private Limited"` and `"Devgiri Chemicals Pvt Ltd"`.
- **Why it was wrong:** The dataset has 5 companies currently named `Devgiri Chemicals Private Limited`, **plus** a 6th company (`U79601GJ1996PLC163431`, `Lotusfield Chemicals (India) Limited`) whose `old_name` is `"Devgiri Chemicals Limited"`. The search engine was right to return 6 records; the test assumption overlooked cross-name `old_name` matching.
- **How it was detected:** `vitest run` failed 3 tests (`expected 6 to be 5`) in [03-phase-2-search-engine-and-csv.md](../ai-chats/03-phase-2-search-engine-and-csv.md).
- **What changed:** Inspected `companies.generated.json` for all `Devgiri`+`Chem` records and updated assertions to verify `5` current-name entities (`score` higher) strictly outrank the `6`th `old_name` match (`U79601GJ1996PLC163431`).
- **How it was verified:** `search.test.ts` passed all `16/16` tests.

### Mistake 3: Per-Call `Int32Array` Heap Allocations Causing Test Timeout Under Load (Master Audit)
- **What AI initially implemented:** `damerauLevenshteinBounded` in `src/lib/fuzzy.ts` allocated `new Int32Array((m + 1) * cols)` on every token-pair comparison, and `matchCin` ran substring scans even on multi-word non-numeric company names.
- **Why it was wrong:** Single-file unit tests looked fast (`~1.6s`), masking GC/allocation pressure when 6 Vitest workers competed for CPU (`17,288 ms` timeout in `task-477`).
- **How it was detected:** Running the full validation suite under concurrent load during the Master Final Audit.
- **What changed:** Reused a single module-level `SHARED_DP_BUFFER` and added early exits in `matchCin` for `q.length > 23` or non-numeric strings `> 5` chars (`239453b`).
- **How it was verified:** Re-ran `npm test` (`65/65` passed; 424-name loop dropped from timeout to `5,565 ms`) and added non-CIN fast-rejection coverage in `fuzzy.test.ts`.

### Mistake 4: Missing Modal Focus Trap & Tablet Touch-Target Height (Phase 3 -> Master Audit)
- **What AI initially implemented:** `MobileFilterDrawer.tsx` handled initial focus, `Escape`, and focus restoration, but omitted a `Tab` focus trap and body scroll lock; `Pagination.tsx` shrunk buttons to `36px` at `640px+` (`sm:`).
- **Why it was wrong:** Keyboard users could `Tab` behind the open modal backdrop; `768x1024` touch tablet users received `< 44px` pagination targets.
- **How it was detected:** Deep accessibility code review + Chrome bounding-box metrics (`smallTouchTargetsCount: 5` on `768x1024`).
- **What changed:** Added `Tab`/`Shift+Tab` cycling and overflow lock in `MobileFilterDrawer.tsx`, moved `min-h-[36px]` from `sm:` to `lg:` in `Pagination.tsx`, and added a drawer test in `App.test.tsx` (`239453b`).
- **How it was verified:** `App.test.tsx` (`15/15` pass) and live Chrome audit (`smallTouchTargetsCount: 0` on `768x1024`, `375x812`, `390x844`).

> **Note on Missing Mid-Turn Conversational Challenges:** In `ai-chats/`, the developer's steering took place primarily through structured phase-gate prompts rather than short mid-turn chat pushbacks. In the live interview, the developer should explain personally why they held firm on phase separation, required real Chrome screenshots instead of accepting `vite build`, and manually inspected outputs before approving progression.

---

## 3. Critical Self-Evaluation of the AI Steering Process (Strict Rubric)

| Dimension | Assessment |
|---|---|
| **Prompt clarity & specificity** | **Strong:** Each phase defined exact scope boundaries, invariants, filenames, and validation gates. |
| **Context supplied to AI** | **Strong:** Exact dataset characteristics (`600`, `424`, `90`, `132`, CIN regex), stack constraints, and UX goals were supplied upfront with explicit verification rules. |
| **Breaking complex tasks into phases** | **Strong:** `Phase 0` (audit) -> `1` (data) -> `2` (engine) -> `3` (UI) -> `4` (browser QA) -> `5` (deploy) -> `6–7` (evidence/packaging) prevented premature UI coupling. |
| **Architectural reasoning** | **Strong:** Zero-backend static design fits 600 records (`~61 KB`); pure TS domain modules isolate search/CSV logic from React. |
| **Critical evaluation & error detection** | **Moderate-to-Strong:** Rejecting build-only confidence forced real-browser QA (catching real defects), though `ai-chats/` shows structured phase prompts rather than spontaneous mid-turn human pushback—a minor gap best addressed orally in the demo video. |
| **Independent testing & verification** | **Strong:** `65` automated tests, `tsc --noEmit`, `vite build`, SHA-256 checksums, `npm audit`, and live Chrome checks against Vercel. |
| **Iterative refinement & trade-off ownership** | **Strong:** Restricted OSA vs full Damerau-Levenshtein, cross-filtered facets, disjunctive state/status behavior, and 600-row client-side tradeoffs are explicitly documented and owned. |
| **Weaknesses risking points** | 1) No Antigravity web share URL (`ConversationService` limitation); 2) Demo video not yet recorded; 3) Lack of informal mid-turn human corrections inside `ai-chats/` transcripts; 4) No GitHub Actions CI workflow running tests on push. |
