# Handoff prompt: paste this into a new Claude Code chat

```
Continue my project "Tindahan POS" at /Users/Shared/@Dev/Github/sari-sari-pos
(open Claude Code in that folder).

What it is: an offline-first POS and inventory PWA for Philippine sari-sari stores.
Many owners are older and not comfortable with technology, so the UI must stay
very simple:
- big buttons (56px+), each with an icon and a text label
- an Undo toast instead of "Are you sure?" dialogs
- no hidden menus or swipe-only actions
- Simple/Advanced modes: new power features go behind Advanced

Read these first, then follow them:
- CLAUDE.md: stack, commands and conventions. Money is in integer centavos,
  stock is in base units, all UI text goes in src/i18n/en.ts, and DB writes
  happen only in src/lib/actions.ts, inside Dexie transactions.
- docs/PLAN.md: decisions, current status, the gap fixes, and the v1 feature notes.

Where things are (2026-12-07):
- Repo: https://github.com/mikesaraus/sari-sari-pos (public).
- Live app: https://mikesaraus.github.io/sari-sari-pos/
- CI (.github/workflows/deploy.yml): every push to main runs lint and the
  Playwright e2e tests, then deploys to GitHub Pages. Pull requests run the
  tests only.
- State: npm run build passes, lint has 0 warnings, and 34/34 e2e tests pass
  (Pixel 7 screen, every test fails on any console error).
- Done: the MVP; gap fixes #1–8 (honest profit, negative stock flagged,
  edit/restore customers, PNG icons, e2e tests in CI, expiry alerts, opening
  cash); and from v1:
  - Starter catalog: 149 common products at stock 0. They use the DTI SRP
    bulletin effective 11 May 2026, plus typical prices for non-DTI items,
    and have drawn category icons, no brand art. Items not stocked yet don't
    count as "running low".
  - Barcode scanning: barcodes are stored per unit, so a pack has its own
    code. USB scanners work on Sell; Advanced mode adds a camera scan (the
    built-in BarcodeDetector, or a bundled ZXing wasm reader that works
    offline). An unknown code asks "which product is this?" once, then
    remembers it. 37 starter products have Open Food Facts barcodes
    (src/lib/catalogBarcodes.ts, ODbL, credited in the app).
  - Fixes: PINs that start with 0 work, the PIN pad no longer jumps, the
    Products CSV has one number per column, peso() shows centavos as 2
    digits, and long names no longer widen the page.

Decisions already made (don't re-ask):
- local-only first (no backend until v2: Supabase + PowerSync)
- React + Vite, English-only UI for now (i18n-ready)
- built for one family store first
- starter pictures are drawn icons, not brand photos
- "allow and flag" negative stock
- opening cash only (no end-of-day count yet)

How I like to work:
- For a new piece of work, show me a short plan first.
- After each piece:
  - run npm run build, npm run lint and npm run test:e2e
  - add an e2e test for every new flow
  - update the Status section in docs/PLAN.md
  - tell me what changed
- Don't commit or push unless I ask. When I do: branch, commit, fast-forward
  main, push, then watch the CI run (gh run watch) until deploy succeeds.

Gotchas learned so far:
- npx playwright test serves the last build. Use npm run test:e2e (which
  builds first) after changing app code.
- Product Save does navigate(-1). In tests, waitForURL before the next goto,
  or the "back" lands after it.
- Buttons whose names overlap: match exactly, e.g. "+ Add" vs
  "+ Add bigger unit", or "Pay ₱" vs the "Payless" tile.
- Wait for products to load (a tile, or "No products yet") before
  simulating a scan.
- Open Food Facts search needs an account past page 1. Their full CSV
  export can be streamed and filtered instead.

Still open, needs me or a real phone:
- test the live app on a low-end Android and an iPhone: install prompt,
  icon, and camera scanning
- a usability test with the store owner

Next v1 options (ask me which): Capacitor Android app, Filipino translation
(src/i18n/fil.ts), Bluetooth 58mm receipt printer. Smaller ideas: "hide
starter items I don't sell", and bulk price edit.
```
