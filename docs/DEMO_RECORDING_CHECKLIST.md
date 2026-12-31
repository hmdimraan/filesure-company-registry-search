# Demo Video Recording Checklist

Use this checklist before, during, and after recording your ~7-minute demonstration video.

## 1. Pre-Recording Setup
- [ ] Close unrelated browser tabs, bookmarks bar (if it contains personal links), email/chat notifications, and terminal windows with environment variables or personal files.
- [ ] Ensure no passwords, API keys, tokens, or personal documents (e.g., Desktop icons or personal folders) are visible on screen.
- [ ] Set display resolution cleanly (recommended `1920x1080` or `1280x720` / `1440x900` browser window at `100%` zoom so text is crisp).
- [ ] Run a 10-second microphone test and check playback volume (confirm clear voice without background hum or clipping).
- [ ] Run a 10-second screen-recording test to confirm the recording captures the browser window and cursor cleanly.

## 2. Browser Preparation
- [ ] Open Tab 1 to the live production URL: `https://filesure-company-search-jade.vercel.app` (confirm URL has no leftover `?q=` query params).
- [ ] Open Tab 2 to the public GitHub repository: `https://github.com/hmdimraan/filesure-company-registry-search`.
- [ ] Keep a clean plain-text editor ready (or VS Code empty window) to briefly show the downloaded CSV file during Section 9.
- [ ] Keep Chrome DevTools docked on the right (closed until Section 10) pre-configured for `375x812` mobile inspection.

## 3. Demonstration Order (~7 Minutes)
1. [ ] Introduction & live URL overview (`0:00–0:25`)
2. [ ] Dataset realities: `600` records, `132` duplicate groups, `90` former names, `8` identical `(name, state, status)` pairs (`0:25–1:05`)
3. [ ] Current-name search (`Quillon Agro India Private Limited`) (`1:05–1:30`)
4. [ ] Previous-name search (`Everline Foods Pvt Ltd` -> `Previously:` + ranking) (`1:30–2:00`)
5. [ ] Typo tolerance (`Vasundhra Chemicls`) (`2:00–2:30`)
6. [ ] CIN exact (`U63241UP2023PTC100000`), fragment (`100685`), and Copy CIN (`2:30–3:05`)
7. [ ] Duplicate-company distinction (`Devgiri Chemicals` + `Manthan Logistics` in `Telangana` & `Active`) (`3:05–3:45`)
8. [ ] State/status filters, sorting, pagination, URL sync, and `Devgiri Chemicals` + `Kerala` conflict recovery (`3:45–4:35`)
9. [ ] CSV export (`Export CSV (6)`, inspect file, show disabled `Export CSV (0)`) (`4:35–5:10`)
10. [ ] Mobile responsiveness at `375x812` + mobile filter drawer (`5:10–5:50`)
11. [ ] Architecture & 64 Vitest tests + Chrome QA defect catches on GitHub (`5:50–6:25`)
12. [ ] AI-assisted phased workflow & review (`docs/AI_DEVELOPMENT_PROCESS.md`) (`6:25–6:45`)
13. [ ] Conclusion on live Vercel URL (`6:45–7:00`)

## 4. Post-Recording Verification & Upload
- [ ] Watch the recorded video from start to finish: verify crisp video legibility, clean audio levels, no accidental PII/credential exposure, and 5–10 minute total duration.
- [ ] Upload to an accessible platform permitted by the assessment (e.g., Loom or unlisted YouTube / public link-shared Google Drive).
- [ ] Open the uploaded video URL in a **Private / Incognito browser window** (signed out) to confirm reviewers can watch it without requesting permission or logging in.
- [ ] Record the verified video URL in your final submission message/form.
