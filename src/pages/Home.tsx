import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../lib/db'
import { peso, startOfDay } from '../lib/money'
import { lastBackupAt } from '../lib/actions'
import { useSettings } from '../lib/settings'
import { profitSummary } from '../lib/profit'
import { expiresSoon } from '../lib/expiry'
import { isLow } from '../lib/stock'

const DAY = 86_400_000

function Tile({ to, icon, label, color }: { to: string; icon: string; label: string; color: string }) {
  return (
    <Link to={to} className={`flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-md active:scale-[0.98] ${color}`}>
      <span className="text-6xl" aria-hidden>{icon}</span>
      <span className="text-2xl font-extrabold">{label}</span>
    </Link>
  )
}

export default function Home() {
  const { t } = useTranslation()
  const { settings } = useSettings()

  const stats = useLiveQuery(async () => {
    const sales = await db.sales.where('createdAt').aboveOrEqual(startOfDay()).filter((s) => !s.voided).toArray()
    const customers = await db.customers.filter((c) => !c.archived).toArray()
    const products = await db.products.filter((p) => !p.archived).toArray()
    return {
      sales: sales.reduce((s, x) => s + x.total, 0),
      ...profitSummary(sales),
      count: sales.length,
      utang: customers.reduce((s, c) => s + Math.max(0, c.balance), 0),
      lowStock: products.filter(isLow).length,
      expiring: products.filter((p) => expiresSoon(p)).length,
      hasProducts: products.length > 0,
      needsBackup: products.length > 0 && Date.now() - lastBackupAt() > 7 * DAY,
    }
  })

  return (
    <div className="mx-auto min-h-dvh max-w-3xl p-3 pb-10 lg:max-w-7xl">
      <header className="mb-3 flex items-center gap-2">
        <h1 className="flex-1 truncate text-3xl font-extrabold text-green-800">🏪 {settings.storeName}</h1>
        <Link to="/settings" className="flex min-h-14 items-center rounded-2xl border-2 border-slate-300 bg-white px-4 font-bold">⚙️ {t('nav.settings')}</Link>
      </header>

      <section className="mb-4 grid grid-cols-2 gap-2 rounded-3xl bg-white p-4 shadow lg:grid-cols-3">
        <div>
          <div className="font-bold text-slate-600">{t('home.salesToday')}</div>
          <div className="text-3xl font-extrabold tabular-nums text-green-700">{peso(stats?.sales ?? 0)}</div>
          <div className="text-sm text-slate-600">{t('home.transactions', { count: stats?.count ?? 0 })}</div>
        </div>
        <div>
          <div className="font-bold text-slate-600">{t('home.profitToday')}</div>
          {stats && stats.count > 0 && !stats.known ? (
            <>
              <div className="text-3xl font-extrabold">—</div>
              <Link to="/products" className="text-sm font-bold text-amber-800 underline">{t('home.noCostYet')}</Link>
            </>
          ) : (
            <div className="text-3xl font-extrabold tabular-nums">{peso(stats?.profit ?? 0)}</div>
          )}
        </div>
        {stats?.known && stats.noCostSales > 0 && (
          <Link to="/products" className="col-span-2 text-sm font-bold text-amber-800 underline lg:order-last lg:col-span-3">{t('home.noCostNote', { amount: peso(stats.noCostSales) })}</Link>
        )}
        <div className="col-span-2 border-t pt-2 lg:col-span-1 lg:border-t-0 lg:pt-0">
          <span className="font-bold text-slate-600">{t('home.unpaidUtang')}: </span>
          <span className="text-2xl font-extrabold tabular-nums text-red-700">{peso(stats?.utang ?? 0)}</span>
        </div>
      </section>

      {!!stats?.lowStock && (
        <Link to="/products?low=1" className="mb-3 block rounded-2xl bg-amber-100 p-4 text-lg font-bold text-amber-900">
          ⚠️ {t('home.lowStock', { count: stats.lowStock })} →
        </Link>
      )}
      {!!stats?.expiring && (
        <Link to="/products?exp=1" className="mb-3 block rounded-2xl bg-orange-100 p-4 text-lg font-bold text-orange-900">
          ⏰ {t('home.expiring', { count: stats.expiring })} →
        </Link>
      )}
      {stats?.needsBackup && (
        <Link to="/settings" className="mb-3 block rounded-2xl bg-blue-100 p-4 text-lg font-bold text-blue-900">
          💾 {t('home.backupReminder')} →
        </Link>
      )}
      {stats && !stats.hasProducts && (
        <Link to="/products/new" className="mb-3 block rounded-2xl bg-green-100 p-4 text-lg font-bold text-green-900">
          👋 {t('home.welcome')} →
        </Link>
      )}

      <nav className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile to="/sell" icon="🛒" label={t('nav.sell')} color="bg-green-700 text-white col-span-2 lg:col-span-1" />
        <Tile to="/utang" icon="📒" label={t('nav.utang')} color="bg-amber-300 text-slate-900" />
        <Tile to="/products" icon="📦" label={t('nav.products')} color="bg-sky-600 text-white" />
        <Tile to="/report" icon="📊" label={t('nav.report')} color="bg-white text-slate-900 col-span-2 lg:col-span-1" />
      </nav>
    </div>
  )
}
