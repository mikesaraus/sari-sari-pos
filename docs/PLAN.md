# Sari-Sari POS: Recommendations & Build Plan

## Context
A simple, fast POS with full inventory for small PH sari-sari stores. Many owners are older women who aren't comfortable with technology. It has to work in a browser, as an installable PWA, and as native mobile and desktop apps, and it has to start as close to ₱0 as possible. The app is in English first, but it's designed for sari-sari realities.

## Decisions (confirmed)
- **MVP:** local-only, offline PWA. No backend, ₱0. Cloud sync comes in v2.
- **Framework:** React + Vite + TypeScript + Tailwind; Dexie (IndexedDB) for local data; `vite-plugin-pwa`; react-i18next.
- **Language:** English only at launch, with every string going through i18n so Filipino can be added later without rework.
- **Goal:** built for one family store first. Real-world feedback from that store drives what comes next.

## Status (updated 2026-12-07)
- ✅ **MVP done** (commit `0e182dc`): Home, Sell (photo grid, tingi units, Other amount, sukli bill buttons, cash/GCash/utang, Undo), Utang ledger (payments, manual utang, SMS/share reminder), Products (photo, units, restock, stock count, low stock), Report (periods, best sellers; Advanced: cash drawer, expenses, owner take, void), Settings (Simple/Advanced, PIN, GCash QR, JSON backup/restore, CSV export), GitHub Pages workflow.
- ✅ Verified: `npm run test:e2e` (Playwright, phone screen, in `e2e/`) passes 23/23 with 0 console errors. `npm run lint` has 0 warnings.
- ✅ **Gap fixes (on `main`, deployed):** #1 profit is honest when cost is missing; #2 negative stock is allowed and flagged; #3 edit/remove customers, restore removed products and customers; #4 PNG app icons (installable in Chrome). #5 e2e tests are in the repo, plus a fix for the Undo toast blocking the Pay bar; #6 lint at 0 warnings; #7 expiry dates and alerts; #8 opening cash.
- ⏳ **Next (v1):** Capacitor Android app, barcode scanning, Filipino translation (`src/i18n/fil.ts`), starter product catalog, Bluetooth receipt printer.
- Not done yet: tested on a real low-end Android; usability test with an actual store owner; real-device check of the install prompt and home-screen icon (Android + iPhone).

## Known gaps / TODO (as of 2026-12-07)
**Must fix (affects correctness or trust):**
1. ✅ ~~**Profit is wrong in Simple mode.**~~ Fixed 2026-12-07: "Your cost (optional)" now shows in Simple mode (product form and Add stock). A cost of 0 now means "unknown", so profit only counts items that have a cost (`src/lib/profit.ts`). Home and Report show "—" when no item has a cost, and a note with the sales total that has no cost yet.
2. ✅ ~~**Stock can go negative with no warning.**~~ Fixed 2026-12-07. Decision: **allow and flag** (if the item is in the customer's hand, the count is what's wrong). The cart shows a non-blocking "Stock says only N" hint. In Products, items below 0 sort first with a red "Check count" badge, and the product page tells the owner to use Count stock.
3. ✅ ~~**No way to edit or delete a customer, and no way to restore a removed product.**~~ Fixed 2026-12-07. The customer page has an Edit button (name, phone, Remove customer). It is owner-only and asks for the PIN inside the modal (`PinPrompt`) if one is set. Remove is a soft delete (`customer.archived`, no schema change) with Undo. History and balance are kept; removed customers drop out of lists, the Sell customer picker and the totals. Products and Utang lists end with a "Removed (n)" button (`RemovedSection`, hidden when empty) that has a Restore button per item.
4. ✅ ~~**PWA icons.**~~ Fixed 2026-12-07: `npm run icons` (`@vite-pwa/assets-generator`, `pwa-assets.config.ts`) generates 64/192/512 PNGs, a maskable 512, a 180 apple-touch-icon and favicon.ico from `public/favicon.svg`. Maskable and Apple icons are padded onto the brand green, so there are no black corners. They are wired into the manifest and `index.html`, and Chrome reports 0 installability errors.

**Should do soon:**
5. ✅ ~~Commit the e2e test.~~ Done 2026-12-07: `npm run test:e2e` builds, then runs Playwright against the preview server on a Pixel 7 screen. There are 14 tests in `e2e/`: selling with sukli, Undo, Other amount, utang and payment, profit, negative stock, edit/remove/restore and the PIN prompt, installability and opening offline. Every test fails on any console error, and each one starts with an empty database. Writing the suite found a real bug: **the Undo toast covered the Pay and Save bars for up to 8 seconds**, so taps did nothing. The toast now sits above the bars and lets taps through (except Undo). There's a regression test for it. Not yet run in CI: the deploy workflow could run it before publishing.
6. ✅ ~~Fix the 8 oxlint warnings.~~ Done 2026-12-07; lint is at 0. Providers and hooks are split into separate files: `useSettings` is in `src/lib/settings.ts` with the provider in `components/SettingsProvider.tsx`, `useToast` is in `src/lib/toast.ts`, and `stockLabel` is in `src/lib/stock.ts`. The product form now mounts with its values instead of copying them in an effect. Other amount mounts only while open. Sell's memos get a stable empty list. The backup reminder is computed in Home's query. `Modal` now has `role="dialog"`. New e2e tests cover editing an existing product (stock added while editing is kept on Save) and Other amount starting empty (16 tests).
7. ✅ ~~Expiry dates and alerts.~~ Done 2026-12-07. Each product has one optional `expiry` date: the soonest date on the shelf. You set it in the product form, and Add stock can set it for the new stock. Both are Advanced only. Add stock keeps the soonest date, or takes the new date if the shelf was empty. Everyone sees the alerts: Home shows "N products expire within 7 days", which opens Products filtered to "Expiring" (soonest first), and rows say "Expires in 3 days" or "Expired Dec 5". Sold-out products don't warn. Expiry is also in the Products CSV (`src/lib/expiry.ts`). Also fixed: Save on the product form used to write back the old cost after Add stock changed it.
8. ✅ ~~Opening cash.~~ Done 2026-12-07 (opening cash only; an end-of-day count can come later). A new `cashDays` table holds one row per local date with the opening cash. It was added as Dexie version 2 and is included in backups; backups made before it still restore, and there's a test for that. In Advanced mode, the Report cash drawer for Today and Yesterday has an "Opening cash" button. Setting it adds an Opening cash row with Change and Undo, and the total becomes "Cash that should be in the drawer": opening + cash sales + utang collected − expenses − owner took. Multi-day periods don't show opening cash. Also fixed: the Undo toast was layered above modals, so a keypad or Pay button under it could trigger Undo by mistake. Modals now cover it.
9. Push to GitHub and deploy with the Pages workflow. Test on a real low-end Android, and run a usability test with the store owner. Since 2026-12-07 the workflow runs lint and the e2e tests first (also on pull requests), and deploys only if they pass. Failed runs upload Playwright traces. **Pushed and deployed 2026-12-07:** repo https://github.com/mikesaraus/sari-sari-pos (public), live app https://mikesaraus.github.io/sari-sari-pos/. The first CI run passed (23/23 e2e tests), then deployed. Still to do: test on a real phone and run the usability test with the owner.

**v1 features:** Capacitor Android app, barcode scanning (camera + USB), Filipino translation, starter product catalog, Bluetooth 58mm receipt printing.
**v2:** Supabase + PowerSync sync, login, multiple devices, remote owner view, Tauri desktop.

**Known limitations (OK for now):** the PIN is stored in plain localStorage and only keeps helpers out (it is not real security). Photos are stored as data URLs, so backups grow with the photo count. The JS bundle is 147 KB gzipped (code-split later if needed).

## MVP build steps (done)
1. Scaffold a Vite React TS project with Tailwind, vite-plugin-pwa, Dexie, react-i18next, and React Router. Deploy to Cloudflare Pages or GitHub Pages.
2. Set up the Dexie schema with the tables in §6 (UUID ids, `updatedAt`).
3. **Sell screen:** photo grid with search, cart, an "Other amount" button, a sukli screen with bill buttons, and cash/GCash/utang payment options. Each sale deducts stock in base units.
4. **Utang screen:** customer list with balances, a payment entry form, and history.
5. **Paninda screen:** add/edit products, photo from the camera, units (pack → piece), restock entry, low-stock flag.
6. **Home:** benta/tubo/utang summary for today.
7. **Settings:** Simple/Advanced toggle, PIN/helper mode, backup to a JSON file and restore, CSV export.
8. Then wrap with Capacitor for Android.

## 1. Recommended stack (cheapest, current)

| Layer | Pick | Why |
|---|---|---|
| UI | **SvelteKit (static adapter)** or React + Vite, Tailwind | Small bundle for cheap Android phones. Both build to static files. |
| PWA | `vite-plugin-pwa` (Workbox) | Installable and works offline |
| Local DB (source of truth) | **SQLite WASM (OPFS)** via wa-sqlite, or **Dexie (IndexedDB)** | **Offline-first is a must.** PH signal and prepaid data are unreliable, and a sale should never wait on the internet. |
| Hosting | **Cloudflare Pages** (free) or GitHub Pages | Static and free. Cloudflare is faster in PH and lets you add Workers later. |
| Cloud sync/backup (phase 2) | **Supabase (Postgres + Auth)** + **PowerSync** (free tier) for offline sync. Alternative: **Firebase Firestore**, which has offline persistence built in. | Multi-device use, cloud backup, owner can check the store remotely |
| Mobile native | **Capacitor** (wraps the same web app) | Play Store costs $25 once. iOS is optional ($99/yr). |
| Desktop native | **Tauri 2** | Tiny installer, same codebase |
| Barcode | Phone camera via `BarcodeDetector` / ZXing. USB scanners just act as a keyboard. | |
| Receipt printer | 58mm Bluetooth ESC/POS. Web Bluetooth works on Android Chrome; use a Capacitor plugin for native. | Printing is optional; most stores don't give receipts. |

**About Google Sheets:** don't use it as the database. It has API rate limits, struggles with several devices writing at once, gets slow, and offers no real offline support. Use it as an **export or report target** instead ("Export to Google Sheets/Excel").
**About the free Postgres tiers:** Supabase pauses free projects after about a week with no activity. That's fine as long as the phone is the source of truth and the cloud only syncs and backs up.

**Phase 1 can have no backend at all:** a local-only PWA plus a backup file and Google Drive export costs ₱0 to run and has nothing to break.

## 2. Things the original idea is missing (sari-sari specific)
1. **Utang / listahan (credit ledger).** This is the most important feature after selling: per-customer balance, partial payments, history, and an optional SMS/Messenger reminder.
2. **Tingi / unit conversion.** Buy by the case, sell by the pack or piece (cigarettes per stick, 3-in-1 coffee, shampoo sachets). Each product needs multiple units, each with its own price, and stock is counted in the smallest unit.
3. **Picture-first product grid.** Tap a photo instead of typing. Owners can take their own photos. Add favorites and best-sellers.
4. **Sukli calculator.** Big bill buttons (₱20/50/100/200/500/1000) that show the change in large text.
5. **"Other amount" button** for items that have no barcode or aren't in the list.
6. **GCash/Maya.** Record the payment method and show the owner's QR code on screen.
7. **E-load, bills payment, and ice/water refills** as their own categories.
8. **Restock (pamimili).** Record purchases from Puregold or the supplier with a cost price, which feeds automatic profit (tubo) tracking.
9. **Alerts:** low stock ("Paubos na") and expiry dates.
10. **Cash drawer:** opening cash, expenses, and **"kinuha ng may-ari"** (money the owner takes out for the household) so profit stays accurate.
11. **One home-screen summary:** "Benta ngayon / Tubo ngayon / Utang na di pa bayad".
12. **Helper mode:** a PIN, and a family helper (bantay) can sell but can't edit prices or delete anything.
13. **Backup safety.** A lost or broken phone means lost records, so add automatic backup reminders.
14. **Starter catalog** of common PH products (names, sizes, typical prices, barcodes) so setup takes minutes. Use product names only, not brand logos or artwork.
15. **Language.** Make it English-first but i18n-ready, and **add Filipino/Taglish early.** Older owners will respond much better to it. Bisaya can come later.
16. **Legal:** Label printouts "Not an official receipt". BIR-accredited POS/CAS is a separate, heavy process, so avoid it for now. Customer names in the utang ledger fall under the Data Privacy Act, so keep them local and private.

## 3. Simple vs Advanced mode (good idea, keep it)
- **Simple (default):** Sell, Utang, Paninda (stock), Benta Ngayon. No more than 4 big tiles.
- **Advanced:** Units/conversions, suppliers, cost and margins, reports, users and permissions, categories, CSV import.
- Design rules for older users: base text of 18–20px or more, buttons at least 56px, icon plus a text label on every button, high contrast, no swipe-only or long-press actions, no hidden hamburger menus, **Undo instead of scary confirmation dialogs**, one task per screen, and ₱ amounts always large.
- Test with 3–5 real owners before building more features.

## 4. Competitors to know and beat on simplicity
Loyverse (free, full-featured but complex), Packworks Sari IQ, GrowSari, Utang/listahan apps. Your edge: Tagalog, utang + tingi built in, works offline on cheap phones, and dead-simple design.

## 5. Phased roadmap
- **MVP (local-only PWA):** product grid with photos, cart, sukli, utang ledger, stock deduction, tingi units, restock, daily summary, simple/advanced toggle, backup/export.
- **v1:** Capacitor Android app, barcode scanning, Bluetooth printing, Filipino language, starter catalog.
- **v2:** Supabase + PowerSync sync, account login, multiple devices, remote view for the owner (or their kids in Manila or abroad), Tauri desktop.
- **v3:** reports, supplier management, possible monetization (free core plus paid cloud backup/multi-store).

## 6. Data model (core tables)
products, product_units (name, factor_to_base, price), stock_movements (sale/restock/adjust/spoilage, qty in base unit), sales, sale_items, payments (cash/gcash/utang), customers, utang_entries, expenses, cash_sessions, settings. Use UUIDs and `updated_at` columns everywhere so sync can be added later.

## Verification
- Run Lighthouse PWA checks, and turn on airplane mode mid-sale to confirm checkout still works offline.
- Test on a low-end Android (2–3GB RAM): a sale should complete in 3 taps or fewer for a top item, and the page should load in under 2s.
- Usability test with older owners: can they make a sale and record utang without help?
