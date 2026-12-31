# Demo Video Speaking Guide (~7 Minutes)

This guide accompanies [DEMO_VIDEO_PLAN.md](DEMO_VIDEO_PLAN.md). Use it as talking-point cue cards—speak naturally in your own words rather than reading sentences verbatim.

---

## 1. Opening Introduction (`0:00–0:25`, ~25s)
- **On Screen:** `https://filesure-company-search-jade.vercel.app` loaded cleanly at `/`, desktop view.
- **Talking Points:**
  - Introduce yourself and the project: FileSure Company Search.
  - Explain who it is built for: Indian CAs, company secretaries, legal teams, and analysts looking up registered entities quickly.
- **Natural Example Sentences:**
  - *"Hi, I'm Imran. Today I'll walk through FileSure Company Search, a corporate registry search tool I built for this assignment."*
  - *"It's designed for CAs, lawyers, and compliance analysts who need to pinpoint the exact company record quickly without getting tripped up by duplicate names or typos."*
- **What Not to Claim:** Do not claim live MCA portal connectivity or real corporate filings.

---

## 2. The Company Search Problem & Dataset (`0:25–1:05`, ~40s)
- **On Screen:** Keep the initial view visible; point to the Dataset Overview bar (`600` companies, `424` unique names, `90` former names, `10` states, `4` statuses) and the `Shared name (2 entities)` badges on the first rows.
- **Talking Points:**
  - Supplied CSV has 600 fictional company records and 7 fields.
  - Only 424 current names are unique—132 names are shared across 308 records.
  - 8 pairs even share the exact same name, state, and status, and 90 records have a historical `old_name` (30 of which match another company's current name).
- **Natural Example Sentences:**
  - *"When I audited the 600-record dataset first, I noticed a few tricky edge cases: 132 company names appear multiple times, and eight pairs even share the same name, state, and status."*
  - *"On top of that, 90 companies have a former name—often using abbreviations like Pvt Ltd—so a basic exact-string search would either miss records or merge distinct companies together."*
- **What Not to Claim:** Do not claim LLP/LLPIN support (the dataset only contains CINs).

---

## 3. Current-Name Search (`1:05–1:30`, ~25s)
- **On Screen:** Search bar; type or click into `Quillon Agro India Private Limited` (or `Devgiri Chemicals`).
- **Talking Points:**
  - Case-insensitive, whitespace-tolerant matching.
  - Recognizes `Pvt Ltd` / `Private Limited` and `(India)` / `India` equivalence without altering original displayed names.
- **Natural Example Sentences:**
  - *"Starting with a current name search—if I search 'Quillon Agro India Private Limited', it returns both distinct companies with that name immediately, and keeps the URL synced."*
  - *"It also normalizes punctuation around '(India)' and expands 'Pvt Ltd' and 'Private Limited' under the hood while keeping the official display name untouched."*
- **What Not to Claim:** Do not claim phonetic/Soundex matching or semantic embeddings.

---

## 4. Previous-Name Search (`1:30–2:00`, ~30s)
- **On Screen:** Click the `Everline Foods Pvt Ltd` sample chip.
- **Talking Points:**
  - Finds `Quillon Agro India Private Limited` (`U91543WB1991PTC100411`) via its `old_name`.
  - Clearly labels `Previously: Everline Foods Pvt Ltd` and `Exact Former Name` so users never confuse an old name with the current legal name.
  - Current-name matches always outrank `old_name` matches across the 30 cross-name collisions.
- **Natural Example Sentences:**
  - *"If someone only remembers a company's former name, like 'Everline Foods Pvt Ltd', it surfaces the current entity—Quillon Agro India Private Limited—with an explicit 'Previously' badge and 'Exact Former Name' tag."*
  - *"And when an old name happens to match another company's current name, current-name matches are always ranked higher."*
- **What Not to Claim:** Do not claim full historical name-change timeline dates (only `old_name` and `incorporated` exist in the CSV).

---

## 5. Typo Tolerance (`2:00–2:30`, ~30s)
- **On Screen:** Click the `Vasundhra Chemicls` sample chip.
- **Talking Points:**
  - Bounded Damerau-Levenshtein matching handles missing letters and adjacent transpositions (`Chemicls` -> `Chemicals`).
  - Core brand words are weighted heavily; generic legal words (`Private`, `Limited`) cannot carry irrelevant fuzzy matches, and 1–2 character tokens never fuzzy-match.
- **Natural Example Sentences:**
  - *"For typos—like typing 'Vasundhra Chemicls' missing the 'a'—the engine uses bounded Damerau-Levenshtein distance at the token level, so transpositions and small typos still find all five Vasundhra Chemicals companies."*
  - *"I specifically down-weighted generic terms like 'Private' and 'Limited' so a typo doesn't match hundreds of unrelated Private Limited firms."*
- **What Not to Claim:** Do not claim LLM-powered query rewriting at runtime.

---

## 6. CIN Search & Copy (`2:30–3:05`, ~35s)
- **On Screen:** Search `U63241UP2023PTC100000`, then clear and search `100685`, then click the Copy CIN button.
- **Talking Points:**
  - Supports full 21-character CINs (`Exact CIN`), prefixes (`U63241UP`), and meaningful fragments (`100685` -> `CIN Fragment`).
  - Short 1–3 digit numbers are ignored to avoid matching every CIN.
  - One-click Copy CIN shows `"Copied"` confirmation and updates the `aria-live` region.
- **Natural Example Sentences:**
  - *"Users can also look up by the 21-character CIN—either the full identifier or a meaningful fragment like '100685'—and copy the CIN in one click."*
- **What Not to Claim:** Do not claim CIN checksum validation against live MCA records or LLPIN lookup.

---

## 7. Duplicate-Company Distinction (`3:05–3:45`, ~40s)
- **On Screen:** Click `Devgiri Chemicals` (shows 6 matches), then search `Manthan Logistics` and apply `Telangana` + `Active` filters.
- **Talking Points:**
  - `Devgiri Chemicals` preserves all 5 distinct `Devgiri Chemicals Private Limited` records across states plus 1 historical `old_name` match (`Lotusfield Chemicals (India) Limited`), ranked 6th.
  - `Manthan Logistics` in `Telangana` (`Active`) proves even same-name, same-state, same-status pairs stay separated by CIN, incorporation date (`23 Oct 1997` vs `05 Dec 2000`), and paid-up capital.
- **Natural Example Sentences:**
  - *"Searching 'Devgiri Chemicals' returns all five distinct companies sharing that current name, plus a sixth company whose former name was Devgiri Chemicals Limited—never collapsed or deduplicated."*
  - *"And here with 'Manthan Logistics' filtered to Telangana and Active, both companies share the same name, state, and status, so the CIN, incorporation date, and capital make it obvious which one you're looking at."*
- **What Not to Claim:** Do not claim director names, registered addresses, or parent-subsidiary trees.

---

## 8. State & Status Filters, Sorting, Pagination & Recovery (`3:45–4:35`, ~50s)
- **On Screen:** Clear query; toggle `Delhi` (`70`) + `Active` (`42`), switch sort to `Capital (High–Low)`, advance to Page 2, then test `Devgiri Chemicals` + `Kerala` conflict.
- **Talking Points:**
  - Multi-select state (`10`) and status (`4`) filters with cross-filtered live counts and removable chips.
  - Deterministic sorting and pagination (`25` / `50` / `100` rows) synced to URL parameters (supporting Back/Forward).
  - Zero-result conflict state explains hidden matches (`Your active filters hid 6 companies...`) with a one-click reset.
- **Natural Example Sentences:**
  - *"The sidebar lets you combine state and status filters with live counts, sort by capital or incorporation date, and page through results—all synced to the URL so Back and Forward work."*
  - *"If a filter combination hides valid search matches—like searching Devgiri Chemicals with Kerala selected—it tells you six matches exist in other states and gives you a one-click button to clear filters."*
- **What Not to Claim:** Do not claim server-side pagination or database queries.

---

## 9. CSV Export (`4:35–5:10`, ~35s)
- **On Screen:** Click `Export CSV (6)` on the `Devgiri Chemicals` search, open the downloaded `.csv` in a plain text editor, and briefly show `zzzzqqqqxxxx` disabling `Export CSV (0)`.
- **Talking Points:**
  - Exports exactly the currently filtered/matched rows (or all 600 when unfiltered) with the original 7 columns and exact integer INR capital.
  - RFC 4180 quoting, UTF-8 BOM for Windows Excel, and formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` including leading whitespace).
- **Natural Example Sentences:**
  - *"Clicking 'Export CSV' downloads only the filtered rows—all six Devgiri matches here—preserving the exact seven-column schema and integer capital."*
  - *"Under the hood, the exporter follows RFC 4180 escaping and prefixes any dangerous spreadsheet formula characters so exported files stay safe in Excel."*
- **What Not to Claim:** Do not claim XLSX multi-sheet formatting (it is clean RFC 4180 CSV).

---

## 10. Mobile Responsiveness & Accessibility (`5:10–5:50`, ~40s)
- **On Screen:** Open Chrome DevTools Device Toolbar at `375x812`; scroll cards and open the `Filters` drawer.
- **Talking Points:**
  - Single-DOM table-to-card responsive layout: 1-column cards on mobile (`375px`), 2-column cards on tablet (`768px–1024px`), 6-column table at `1280px+`, zero horizontal overflow.
  - Accessible mobile filter drawer (`role="dialog"`), `44px` touch targets, `/` and `Esc` keyboard shortcuts, icon+text status badges, and `aria-live` announcements.
- **Natural Example Sentences:**
  - *"At 375 pixels wide, each row switches cleanly into a stacked card with zero horizontal scrolling, and the sidebar moves into a modal filter drawer with live result counts."*
  - *"For accessibility, status badges pair icons with labels instead of relying on color alone, and keyboard shortcuts like slash to focus and Escape to clear work across the app."*
- **What Not to Claim:** Do not claim manual screen-reader testing with NVDA/JAWS unless you actually performed it.

---

## 11. Architecture & Testing (`5:50–6:25`, ~35s)
- **On Screen:** Switch to the GitHub repository tab (`https://github.com/hmdimraan/filesure-company-registry-search`), showing `scripts/prepare-data.mjs`, `src/lib/`, and `src/__tests__/`.
- **Talking Points:**
  - Zero-backend architecture: 600 records (~61 KB CSV) validated at build time into typed JSON for instant client-side search.
  - Pure TypeScript search/CSV modules separated from React UI and URL state.
  - `64` passing Vitest unit + integration tests across `6` files, plus real headless Chrome QA across `6` viewports that caught and fixed tablet table clipping and a stale export button label.
- **Natural Example Sentences:**
  - *"Because the dataset is 600 records, I kept the architecture simple: build-time CSV validation, pure TypeScript search and CSV libraries, and a thin React layer on top."*
  - *"Everything is backed by 64 Vitest unit and UI integration tests—plus real headless Chrome checks across six viewports, which actually caught a tablet column-clipping bug and a stale export label before deployment."*
- **What Not to Claim:** Do not claim 100% line coverage if a coverage report wasn't generated, or end-to-end Playwright CI workflows if none were configured.

---

## 12. AI Usage, Real AI Mistake & Developer Review (`6:25–6:45`, ~20s)
- **On Screen:** Open `docs/AI_DEVELOPMENT_PROCESS.md` or `ai-chats/05-phase-4-browser-qa.md` on GitHub.
- **Talking Points:**
  - Developed through strict phase gates (`Phases 0–6`)—dataset audit first, then data pipeline, domain logic, UI, browser QA, and deployment.
  - **Genuine example of something the AI got wrong & how I caught it:** In Phase 3, the AI set the desktop table breakpoint to `md:` (`768px`) and left `"Exported (6)"` active on the disabled `Export CSV` button for 2.4 seconds even after filters reduced results to `0`. Automated jsdom tests missed both issues—real headless Chrome screenshots in Phase 4 (`03-tablet-768x1024.png` and `07-desktop-zero-result-conflict.png`) exposed the clipped `Paid-up Capital` column and stale `"Exported (6)"` text, so I directed fixes and added a regression test.
  - (Secondary example from Phase 2: AI initially wrote a test assuming `5` matches for `Devgiri Chemicals Private Limited`, when the search engine rightly surfaced `6` because `Lotusfield Chemicals (India) Limited` matched on `old_name: "Devgiri Chemicals Limited"`.)
- **Natural Example Sentences:**
  - *"I used AI in gated phases, and didn't trust passing unit tests alone. In Phase 4, inspecting real Chrome screenshots at 768px caught that the table clipped Paid-up Capital, and another screenshot showed the Export button still saying 'Exported (6)' when zero results were visible—so we fixed both and added regression tests."*
- **What Not to Claim:** Do not claim AI worked autonomously without review or invent assessment scores.

---

## 13. Conclusion (`6:45–7:00`, ~15s)
- **On Screen:** Return to `https://filesure-company-search-jade.vercel.app`.
- **Talking Points:**
  - Summarize where everything lives (live Vercel URL + public GitHub repo with tests, QA evidence, and exported chat logs).
  - Thank the reviewer naturally.
- **Natural Example Sentences:**
  - *"The live app is deployed on Vercel and the full source, tests, and exported AI transcripts are in the public GitHub repository. Thanks for watching."*
- **What Not to Claim:** Do not mention unbuilt future roadmap features as already implemented.
