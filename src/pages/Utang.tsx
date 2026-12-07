import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db, type Customer } from '../lib/db'
import { addCustomer, addManualUtang, archiveCustomer, deleteUtangEntry, recordPayment, updateCustomer } from '../lib/actions'
import { peso, toCentavos } from '../lib/money'
import { useSettings } from '../lib/settings'
import { AmountDisplay, AmountPad, Button, Field, Modal, Page, PinPrompt, RemovedSection, inputClass } from '../components/ui'
import { useToast } from '../lib/toast'

export function UtangList() {
  const { t } = useTranslation()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  const all = useLiveQuery(() => db.customers.toArray(), []) ?? []
  const customers = all.filter((c) => !c.archived)
  const removed = all.filter((c) => c.archived).sort((a, b) => a.name.localeCompare(b.name))
  const q = search.trim().toLowerCase()
  const list = customers.filter((c) => c.name.toLowerCase().includes(q)).sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name))
  const totalOwed = customers.reduce((s, c) => s + Math.max(0, c.balance), 0)

  return (
    <Page title={t('nav.utang')} wide>
      <div className="mb-3 rounded-2xl bg-amber-100 p-4">
        <div className="font-bold">{t('utang.totalOwed')}</div>
        <div className="text-4xl font-extrabold tabular-nums text-red-700">{peso(totalOwed)}</div>
      </div>
      <div className="mb-3 flex gap-2">
        <input className={inputClass} placeholder={`🔍 ${t('utang.search')}`} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button onClick={() => { setName(search); setPhone(''); setAdding(true) }} className="shrink-0">+ {t('utang.add')}</Button>
      </div>
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2 2xl:grid-cols-3">
        {list.map((c) => (
          <li key={c.id}>
            <Link to={`/utang/${c.id}`} className="flex min-h-16 items-center rounded-2xl bg-white p-4 shadow active:bg-slate-100">
              <span className="min-w-0 flex-1 break-words text-xl font-bold">{c.name}</span>
              <span className={`text-2xl font-extrabold tabular-nums ${c.balance > 0 ? 'text-red-700' : 'text-green-700'}`}>{c.balance > 0 ? peso(c.balance) : t('utang.paidUp')}</span>
            </Link>
          </li>
        ))}
      </ul>
      {customers.length === 0 && <p className="mt-6 text-center text-lg text-slate-600">{t('utang.empty')}</p>}
      <RemovedSection items={removed.map((c) => ({
        id: c.id,
        label: c.name,
        detail: c.balance > 0 ? `${t('utang.balance')}: ${peso(c.balance)}` : undefined,
        onRestore: async () => { await archiveCustomer(c.id, false); toast(t('common.restored', { name: c.name }), () => archiveCustomer(c.id)) },
      }))} />

      <Modal open={adding} onClose={() => setAdding(false)} title={t('utang.add')}>
        <Field label={t('utang.name')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        <Field label={t('utang.phone')}><input className={inputClass} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Button className="w-full text-xl" disabled={!name.trim()} onClick={async () => { await addCustomer(name, phone); setAdding(false); setSearch('') }}>✓ {t('common.save')}</Button>
      </Modal>
    </Page>
  )
}

export function UtangDetail() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const toast = useToast()
  const [mode, setMode] = useState<'pay' | 'add' | null>(null)
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')

  const customer = useLiveQuery(() => db.customers.get(id), [id])
  const entries = useLiveQuery(() => db.utang.where('customerId').equals(id).reverse().sortBy('createdAt'), [id]) ?? []
  const sales = useLiveQuery(async () => {
    const ids = entries.map((e) => e.saleId).filter((x): x is string => !!x)
    const list = await db.sales.bulkGet(ids)
    return new Map(list.filter((s) => !!s).map((s) => [s.id, s]))
  }, [entries])

  if (!customer) return <Page title={t('nav.utang')}><p>…</p></Page>

  const open = (m: 'pay' | 'add') => { setValue(''); setNote(''); setMode(m) }
  const save = async () => {
    const amount = toCentavos(value)
    if (!amount) return
    const entryId = mode === 'pay' ? await recordPayment(customer.id, amount) : await addManualUtang(customer.id, amount, note.trim())
    setMode(null)
    toast(mode === 'pay' ? t('utang.paymentSaved', { amount: peso(amount) }) : t('utang.utangSaved', { amount: peso(amount) }), () => deleteUtangEntry(entryId))
  }

  const shareText = t('utang.reminder', { name: customer.name, amount: peso(customer.balance) })

  return (
    <Page title={customer.name}>
      <div className="mb-3 rounded-2xl bg-white p-4 text-center shadow">
        <div className="text-lg font-bold text-slate-600">{t('utang.balance')}</div>
        <div className={`text-5xl font-extrabold tabular-nums ${customer.balance > 0 ? 'text-red-700' : 'text-green-700'}`}>{peso(customer.balance)}</div>
        {customer.phone && <div className="mt-1 text-slate-600">📞 {customer.phone}</div>}
        <Button variant="secondary" className="mt-3" onClick={() => setEditing(true)}>✏️ {t('utang.edit')}</Button>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Button className="text-xl" onClick={() => open('pay')}>💵 {t('utang.pay')}</Button>
        <Button variant="warning" className="text-xl" onClick={() => open('add')}>+ {t('utang.addUtang')}</Button>
      </div>
      {customer.balance > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {customer.phone && <a href={`sms:${customer.phone}?body=${encodeURIComponent(shareText)}`} className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-slate-300 bg-white font-bold">✉️ {t('utang.sms')}</a>}
          {'share' in navigator && <Button variant="secondary" onClick={() => navigator.share({ text: shareText }).catch(() => {})}>📤 {t('utang.share')}</Button>}
        </div>
      )}

      <h2 className="mb-2 text-xl font-extrabold">{t('utang.history')}</h2>
      <ul className="divide-y rounded-2xl bg-white shadow">
        {entries.map((e) => {
          const sale = e.saleId ? sales?.get(e.saleId) : undefined
          return (
            <li key={e.id} className="flex items-start gap-2 p-3">
              <div className="flex-1">
                <div className="font-bold">{e.type === 'payment' ? `💵 ${t('utang.paid')}` : `📒 ${t('utang.charged')}`}</div>
                <div className="text-sm text-slate-600">{new Date(e.createdAt).toLocaleString()}</div>
                {sale && <div className="text-sm text-slate-700">{sale.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</div>}
                {e.note && <div className="text-sm text-slate-700">{e.note}</div>}
              </div>
              <div className={`text-xl font-extrabold tabular-nums ${e.type === 'payment' ? 'text-green-700' : 'text-red-700'}`}>
                {e.type === 'payment' ? '−' : '+'}{peso(e.amount)}
              </div>
            </li>
          )
        })}
        {entries.length === 0 && <li className="p-3 text-slate-600">{t('utang.noHistory')}</li>}
      </ul>

      <Modal open={!!mode} onClose={() => setMode(null)} title={mode === 'pay' ? t('utang.pay') : t('utang.addUtang')}>
        {mode === 'add' && <input className={`${inputClass} mb-3`} placeholder={t('utang.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />}
        <AmountDisplay value={value} />
        {mode === 'pay' && customer.balance > 0 && (
          <Button variant="secondary" className="mb-2 w-full" onClick={() => setValue(String(customer.balance / 100))}>{t('utang.payAll', { amount: peso(customer.balance) })}</Button>
        )}
        <AmountPad value={value} onChange={setValue} />
        <Button className="mt-3 w-full text-xl" disabled={!toCentavos(value)} onClick={save}>✓ {t('common.save')}</Button>
      </Modal>

      {editing && <EditCustomer customer={customer} onClose={() => setEditing(false)} />}
    </Page>
  )
}

/** Owner-only (asks for the PIN if one is set): fix name/phone or remove the customer (Undo, can be restored). */
function EditCustomer({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const { t } = useTranslation()
  const { unlocked, unlock } = useSettings()
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(customer.name)
  const [phone, setPhone] = useState(customer.phone)

  return (
    <Modal open onClose={onClose} title={t('utang.editTitle')}>
      {!unlocked ? <PinPrompt onUnlock={unlock} /> : (
        <>
          <Field label={t('utang.name')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t('utang.phone')}><input className={inputClass} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <Button className="mb-6 w-full text-xl" disabled={!name.trim()} onClick={async () => { await updateCustomer(customer.id, { name, phone }); onClose() }}>✓ {t('common.save')}</Button>
          {customer.balance > 0 && <p className="mb-2 text-slate-700">{t('utang.removeNote', { name: customer.name, amount: peso(customer.balance) })}</p>}
          <Button variant="secondary" className="w-full" onClick={async () => {
            await archiveCustomer(customer.id)
            toast(t('utang.removed', { name: customer.name }), () => archiveCustomer(customer.id, false))
            navigate('/utang', { replace: true })
          }}>🗑 {t('utang.removeCustomer')}</Button>
        </>
      )}
    </Modal>
  )
}
