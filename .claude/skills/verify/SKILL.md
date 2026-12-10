---
name: verify
description: Run before every commit that touches code in SLINGBRAWL. Typecheck, unit/data tests, production build, then tick the current phase's Done-when.
---
1. `npm run typecheck`
2. `npm test -- --silent`
3. `npm run build`
4. If the phase touched `src/ui/**`, `src/view3d/**` or `src/platform/**`: `npm run preview` in the background, then `node tools/check_devices.mjs http://localhost:4173/ --out shots --wait 3000`. Read its text output; open images only as one `python3 tools/contact_sheet.py` sheet, within the phase's screenshot budget.
5. Re-read the phase file's `## Done when` and tick only items with evidence (command output or test name).
Never playtest by hand: the user and Gemini test on real devices. Never commit with a red step; fix it or mark the phase PARTIAL.
