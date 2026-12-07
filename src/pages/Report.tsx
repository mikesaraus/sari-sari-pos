import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db, type Expense } from '../lib/db'
import { addExpense, setOpeningCash, voidSale } from '../lib/actions'
import { dayKey, peso, startOfDay, toCentavos, toPesoString } from '../lib/money'
import { useSettings } from '../lib/settings'
import { profitSummary } from '../lib/profit'
import { AmountDisplay, AmountPad, Button, Modal, Page, PinGate, inputClass } from '../components/ui'
import { useToast } from '../lib/toast'

const DAY = 86_400_000
type Period = 'today' | 'yesterday' | 'week' | 'month'

function range(p: Period): [number, number] {
  const today = startOfDay()
  switch (p) {
    case 'today': return [today, Infinity]
    case 'yesterday': return [today - DAY, today]
    case 'week': return [today - 6 * DAY, Infinity]
    case 'month': return [today - 29 * DAY, Infinity]
  }
}

export default function Report() {
  const { unlocked, unlock } = useSettings()
  return <PinGate unlocked={unlocked} onUnlock={unlock}><ReportBody /></PinGate>
}

function Stat({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 shadow">
      <div className="font-bold text-slate-600">{label}</div>
      <div className={`text-3xl font-extrabold tabular-nums ${tone}`}>{value}</div>
    </div>
  )
}

function ReportBody() {
  const { t } = useTranslation()
  const { advanced } = useSettings()
  const toast = useToast()
  const [period, setPeriod] = useState<Period>('today')
  const [expenseType, setExpenseType] = useState<Expense['type'] | null>(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [openingOpen, setOpeningOpen] = useState(false)
  const [from, to] = range(period)
  const singleDay = period === 'today' || period === 'yesterday' // opening cash is per day
  const day = dayKey(from)

  const data = useLiveQuery(async () => {
    const all = await db.sales.where('createdAt').between(from, to, true, false).toArray()
    const sales = all.filter((s) => !s.voided)
    const payments = await db.utang.where('createdAt').between(from, to, true, false).filter((e) => e.type === 'payment').toArray()
    const expenses = await db.expenses.where('createdAt').between(from, to, true, false).toArray()
    const byMethod = { cash: 0, gcash: 0, utang: 0 }
    const items = new Map<string, { name: string; qty: number; total: number }>()
    for (const s of sales) {
      byMethod[s.payment] += s.total
      for (const i of s.items) {
        const key = `${i.name} (${i.unitName})`
        const row = items.get(key) ?? { name: key, qty: 0, total: 0 }
        row.qty += i.qty
        row.total += i.qty * i.price
        items.set(key, row)
      }
    }
    const spent = expenses.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
    const ownerTook = expenses.filter((e) => e.type === 'owner_take').reduce((s, e) => s + e.amount, 0)
    const collected = payments.reduce((s, e) => s + e.amount, 0)
    const opening = singleDay ? (await db.cashDays.where('date').equals(day).first())?.openingCash : undefined
    return {
      opening,
      total: sales.reduce((s, x) => s + x.total, 0),
      ...profitSummary(sales),
      count: sales.length,
      byMethod, collected, spent, ownerTook, expenses,
      top: [...items.values()].sort((a, b) => b.total - a.total).slice(0, 10),
      recent: all.sort((a, b) => b.createdAt - a.createdAt).slice(0, 50),
    }
  }, [from, to, singleDay, day])

  const periods: [Period, string][] = [['today', t('report.today')], ['yesterday', t('report.yesterday')], ['week', t('report.week')], ['month', t('report.month')]]

  const saveExpense = async () => {
    if (!expenseType) return
    const e = await addExpense(expenseType, toCentavos(amount), note.trim())
    setExpenseType(null)
    toast(t('report.expenseSaved', { amount: peso(e.amount) }), () => db.expenses.delete(e.id))
  }

  return (
    <Page title={t('nav.report')} wide>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {periods.map(([p, label]) => (
          <button key={p} onClick={() => setPeriod(p)} className={`min-h-14 rounded-2xl border-2 font-bold ${period === p ? 'border-green-700 bg-green-700 text-white' : 'border-slate-300 bg-white'}`}>{label}</button>
        ))}
      </div>

      {data && (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
            <Stat label={t('report.sales')} value={peso(data.total)} tone="text-green-700" />
            <Stat label={t('report.profit')} value={data.count > 0 && !data.known ? '—' : peso(data.profit - data.spent)} />
            <Stat label={`💵 ${t('pay.cash')}`} value={peso(data.byMethod.cash)} />
            <Stat label={`📱 ${t('pay.gcash')}`} value={peso(data.byMethod.gcash)} />
            <Stat label={`📒 ${t('report.newUtang')}`} value={peso(data.byMethod.utang)} tone="text-red-700" />
            <Stat label={t('report.utangCollected')} value={peso(data.collected)} tone="text-green-700" />
          </div>
          <p className="mb-4 text-slate-600">{t('home.transactions', { count: data.count })}{data.spent > 0 && ` · ${t('report.profitNote')}`}</p>
          {data.count > 0 && !data.known && <p className="-mt-2 mb-4 font-bold text-amber-800">{t('home.noCostYet')}</p>}
          {data.known && data.noCostSales > 0 && <p className="-mt-2 mb-4 font-bold text-amber-800">{t('home.noCostNote', { amount: peso(data.noCostSales) })}</p>}

          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-4">
          {advanced && (
            <section className="mb-4 rounded-2xl bg-white p-3 shadow">
              <h2 className="mb-2 text-xl font-extrabold">{t('report.cashDrawer')}</h2>
              {singleDay && (
                <div className="mb-1 flex items-center justify-between gap-2 border-b pb-2">
                  {data.opening === undefined ? (
                    <Button variant="secondary" className="w-full" onClick={() => { setAmount(''); setOpeningOpen(true) }}>💵 {t('report.setOpening')}</Button>
                  ) : (
                    <>
                      <span className="text-lg">{t('report.openingCash')}</span>
                      <span className="flex items-center gap-2">
                        <span className="text-lg tabular-nums">{peso(data.opening)}</span>
                        <Button variant="ghost" onClick={() => { setAmount(toPesoString(data.opening ?? 0)); setOpeningOpen(true) }}>✏️ {t('report.changeOpening')}</Button>
                      </span>
                    </>
                  )}
                </div>
              )}
              <Row label={t('report.cashSales')} value={data.byMethod.cash} />
              <Row label={t('report.utangCollected')} value={data.collected} />
              <Row label={t('report.expenses')} value={-data.spent} />
              <Row label={t('report.ownerTook')} value={-data.ownerTook} />
              <div className="mt-2 flex justify-between border-t pt-2 text-xl font-extrabold">
                <span>{data.opening === undefined ? t('report.expectedCash') : t('report.expectedInDrawer')}</span>
                <span className="tabular-nums">{peso((data.opening ?? 0) + data.byMethod.cash + data.collected - data.spent - data.ownerTook)}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => { setAmount(''); setNote(''); setExpenseType('expense') }}>− {t('report.addExpense')}</Button>
                <Button variant="secondary" onClick={() => { setAmount(''); setNote(''); setExpenseType('owner_take') }}>🏠 {t('report.ownerTook')}</Button>
              </div>
            </section>
          )}

          <div className={advanced ? '' : 'lg:col-span-2'}>
          <h2 className="mb-2 text-xl font-extrabold">{t('report.topItems')}</h2>
          <ul className="mb-4 divide-y rounded-2xl bg-white shadow">
            {data.top.map((i) => (
              <li key={i.name} className="flex justify-between p-3"><span><b>{i.qty}×</b> {i.name}</span><b className="tabular-nums">{peso(i.total)}</b></li>
            ))}
            {data.top.length === 0 && <li className="p-3 text-slate-600">{t('report.noSales')}</li>}
          </ul>
          </div>
          </div>

          {advanced && (
            <>
              <h2 className="mb-2 text-xl font-extrabold">{t('report.recentSales')}</h2>
              <ul className="divide-y rounded-2xl bg-white shadow">
                {data.recent.map((s) => (
                  <li key={s.id} className={`flex items-center gap-2 p-3 ${s.voided ? 'opacity-50' : ''}`}>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold">{peso(s.total)} · {t(`pay.${s.payment}`)}{s.voided && ` · ${t('report.voided')}`}</div>
                      <div className="text-sm text-slate-600">{new Date(s.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</div>
                    </div>
                    {!s.voided && <Button variant="ghost" onClick={async () => { await voidSale(s.id); toast(t('report.saleVoided')) }}>↶ {t('report.void')}</Button>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <Modal open={openingOpen} onClose={() => setOpeningOpen(false)} title={t('report.openingCash')}>
        <p className="mb-3 text-lg">{t('report.openingHint')}</p>
        <AmountDisplay value={amount} />
        <AmountPad value={amount} onChange={setAmount} />
        <Button className="mt-3 w-full text-xl" onClick={async () => {
          const value = toCentavos(amount)
          const before = await setOpeningCash(day, value)
          setOpeningOpen(false)
          toast(t('report.openingSaved', { amount: peso(value) }), () => { setOpeningCash(day, before) })
        }}>✓ {t('common.save')}</Button>
      </Modal>

      <Modal open={!!expenseType} onClose={() => setExpenseType(null)} title={expenseType === 'owner_take' ? t('report.ownerTook') : t('report.addExpense')}>
        <input className={`${inputClass} mb-3`} placeholder={expenseType === 'owner_take' ? t('report.ownerNote') : t('report.expenseNote')} value={note} onChange={(e) => setNote(e.target.value)} />
        <AmountDisplay value={amount} />
        <AmountPad value={amount} onChange={setAmount} />
        <Button className="mt-3 w-full text-xl" disabled={!toCentavos(amount)} onClick={saveExpense}>✓ {t('common.save')}</Button>
      </Modal>
    </Page>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between py-1 text-lg"><span>{label}</span><span className="tabular-nums">{value < 0 ? `− ${peso(-value)}` : peso(value)}</span></div>
}
