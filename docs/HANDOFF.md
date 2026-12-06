# Handoff prompt: paste this into a new Claude Code chat

```
Continue my project "Tindahan POS" at /Users/Shared/@Dev/Github/sari-sari-pos
(open Claude Code in that folder).

What it is: an offline-first POS + inventory PWA for Philippine sari-sari stores.
Many owners are older and not comfortable with technology, so the UI must stay
very simple: big buttons, an icon + text label on each, an Undo toast instead
of "Are you sure?" dialogs, and Simple/Advanced modes.

Read these first, then follow them:
- CLAUDE.md: stack, commands, conventions (money in centavos, stock in base
  units, all UI text in src/i18n/en.ts, DB writes only in src/lib/actions.ts)
- docs/PLAN.md: decisions, status, and the "Known gaps / TODO" list

Current state: the MVP is built and working (Sell, Utang ledger, Products with
tingi units, Report, Settings with PIN/backup/GCash QR). The build passes, and
a Playwright end-to-end run passed 11/11. Stack: React 19 + Vite + TS +
Tailwind v4 + Dexie (IndexedDB) + vite-plugin-pwa + react-i18next. It is
local-only: no backend yet. Cloud sync (Supabase + PowerSync) is planned for v2.

Decisions already made (don't re-ask): local-only first, React + Vite,
English-only UI for now (i18n-ready), built for one family store first.

Next: work through "Known gaps / TODO" in docs/PLAN.md in order, starting with
#1 (profit is wrong in Simple mode because cost is hidden). Before starting,
show me your plan for the first few items. After each item, run
`npm run build`, update the Status/TODO sections in docs/PLAN.md, and tell me
what changed. Don't commit or push unless I ask.
```
