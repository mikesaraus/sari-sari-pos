# Tindahan POS

A simple, offline-first point-of-sale and inventory app for small stores such as sari-sari stores, and (in Expert mode) eateries and food stalls with open dine-in orders. It's designed to be easy for anyone, including older owners who aren't comfortable with technology.

- **Works without internet.** All data lives on the device (IndexedDB via Dexie).
- **Installable** as an app on Android, iPhone, and desktop (PWA).
- **Free to host:** GitHub Pages or Cloudflare Pages. There's no server to run.

## Features
- **Sell:** tap product photos. Pick the unit (per pack or per piece/tingi). "Other amount" button. Bill buttons (₱20–₱1000) show the change (sukli) in big text.
- **Payments:** cash, GCash/Maya (shows your QR code), or utang.
- **Utang ledger:** customer balances, payments, history, and SMS/share reminders.
- **Products:** photo from the camera, price, stock, bigger units (pack/case), restock, stock count, low-stock alerts.
- **Report:** sales, profit, best sellers. In Advanced mode, also expenses, "owner took money", the cash drawer, and cancelling a sale.
- **Simple / Advanced mode.** Simple hides costs, units, and categories.
- **Owner PIN:** helpers can sell but can't edit products, see reports, or change settings.
- **Undo** after every sale or payment instead of "Are you sure?" popups.
- **Backup:** save and restore a JSON file, and export sales and products to CSV (opens in Excel or Google Sheets).

## Develop
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
npm run preview    # test the production build (PWA/offline) at http://localhost:4173
```

## Deploy (free)
- **GitHub Pages:** push to `main`, then go to Settings → Pages → Source: GitHub Actions. `.github/workflows/deploy.yml` does the rest.
- **Cloudflare Pages:** connect the repo, set the build command to `npm run build` and the output folder to `dist`.

## Code map
- `src/lib/db.ts`: database schema. Money is stored in centavos. Every row has a UUID and `updatedAt`, so sync is ready.
- `src/lib/actions.ts`: all business logic (sale, void, restock, utang, backup).
- `src/lib/settings.tsx`: mode, PIN, GCash QR (stored in localStorage).
- `src/i18n/en.ts`: **all UI text**. To add Filipino, copy it to `fil.ts` and register it in `src/i18n/index.ts`.
- `src/components/ui.tsx`: big-button design kit, number keypad, Undo toast, PIN gate.
- `src/pages/*`: screens.

The plan, decisions, and current status are in [docs/PLAN.md](docs/PLAN.md).

## Roadmap
- v1: Android app via Capacitor, barcode scanning, Bluetooth receipt printer, Filipino language, starter product catalog.
- v2: cloud sync and multiple devices (Supabase + PowerSync), remote view for the owner, desktop app via Tauri.

_Printouts are not official receipts (BIR)._
