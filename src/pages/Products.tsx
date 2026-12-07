import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db, uid, type Product, type ProductUnit } from '../lib/db'
import { archiveProduct, newProduct, restock, saveProduct, setStockCount } from '../lib/actions'
import { peso, toCentavos, toPesoString } from '../lib/money'
import { resizeImage } from '../lib/photo'
import { isLow, stockLabel } from '../lib/stock'
import { daysUntil, expiresSoon, formatDate } from '../lib/expiry'
import { useSettings } from '../lib/settings'
import { AmountPad, Button, Field, Modal, Page, PinGate, ProductImage, RemovedSection, inputClass } from '../components/ui'
import { useToast } from '../lib/toast'
import { StarterProducts } from '../components/StarterProducts'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { looksLikeBarcode, normalizeBarcode } from '../lib/barcode'

export function ProductList() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const lowOnly = params.get('low') === '1'
  const expOnly = params.get('exp') === '1'
  const toast = useToast()
  const [search, setSearch] = useState('')
  const all = useLiveQuery(() => db.products.toArray(), []) ?? []
  const products = all.filter((p) => !p.archived)
  const removed = all.filter((p) => p.archived).sort((a, b) => a.name.localeCompare(b.name))
  const q = search.trim().toLowerCase()
  const expiring = products.filter((p) => expiresSoon(p))
  const list = (expOnly ? expiring : products)
    .filter((p) => p.name.toLowerCase().includes(q) && (!lowOnly || isLow(p)))
    .sort(expOnly
      ? (a, b) => a.expiry!.localeCompare(b.expiry!) // soonest first
      : (a, b) => Number(b.stock < 0) - Number(a.stock < 0) || Number(!!a.notStocked) - Number(!!b.notStocked) || a.name.localeCompare(b.name)) // below-zero first, not-stocked-yet last
  const filtered = lowOnly || expOnly

  return (
    <Page title={t('nav.products')} wide>
      <div className="mb-3 flex gap-2">
        <input className={inputClass} placeholder={`🔍 ${t('products.search')}`} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Link to="/products/new" className="flex min-h-14 shrink-0 items-center rounded-2xl bg-green-700 px-5 font-bold text-white">+ {t('products.add')}</Link>
      </div>
      <div className={`mb-3 grid gap-2 ${expiring.length || expOnly ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <Button className="!px-2" variant={filtered ? 'secondary' : 'primary'} onClick={() => setParams({})}>{t('products.all')} ({products.length})</Button>
        <Button className="!px-2" variant={lowOnly ? 'warning' : 'secondary'} onClick={() => setParams({ low: '1' })}>⚠️ {t('products.lowOnly')}</Button>
        {(expiring.length > 0 || expOnly) && (
          <Button className="!px-2" variant={expOnly ? 'warning' : 'secondary'} onClick={() => setParams({ exp: '1' })}>⏰ {t('products.expiringOnly', { count: expiring.length })}</Button>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2 2xl:grid-cols-3">
        {list.map((p) => (
          <li key={p.id}>
            <Link to={`/products/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-2 shadow active:bg-slate-100">
              <ProductImage photo={p.photo} name={p.name} className="!w-16 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-bold">{p.name}</div>
                {p.notStocked ? <div className="text-slate-500">{t('products.notStocked')}</div> : (
                  <div className={isLow(p) ? 'font-bold text-red-700' : 'text-slate-600'}>
                    {p.stock < 0 ? <span className="mr-1 rounded-lg bg-red-600 px-2 text-white">🔢 {t('products.checkCount')}</span> : isLow(p) && '⚠️ '}{stockLabel(p)}
                  </div>
                )}
                <ExpiryNote product={p} />
              </div>
              <div className="text-xl font-extrabold text-green-700">{peso(p.units[0].price)}</div>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && (all.length === 0 ? (
        <section className="mt-4 rounded-2xl bg-white p-4 shadow">
          <h2 className="mb-2 text-xl font-extrabold">{t('products.starterTitle')}</h2>
          <StarterProducts />
          <p className="mt-3 text-center text-slate-600">{t('products.starterOr')}</p>
        </section>
      ) : <p className="mt-6 text-center text-lg text-slate-600">{lowOnly ? t('products.noLow') : t('products.empty')}</p>)}
      {!filtered && <RemovedSection items={removed.map((p) => ({
        id: p.id,
        label: p.name,
        detail: stockLabel(p),
        onRestore: async () => { await archiveProduct(p.id, false); toast(t('common.restored', { name: p.name }), () => archiveProduct(p.id)) },
      }))} />}
    </Page>
  )
}

interface UnitForm { id: string; name: string; factor: string; price: string; barcodes: string[] }

export function ProductEdit() {
  const { id = 'new' } = useParams()
  const { unlocked, unlock } = useSettings()
  return <PinGate unlocked={unlocked} onUnlock={unlock}><ProductLoader id={id} /></PinGate>
}

/** Waits for the product to load, then mounts the form with it as the starting values. */
function ProductLoader({ id }: { id: string }) {
  const { t } = useTranslation()
  const isNew = id === 'new'
  const existing = useLiveQuery(() => (isNew ? undefined : db.products.get(id)), [id])
  const [params] = useSearchParams()
  const [fresh] = useState(() => {
    // Coming from an unknown scanned barcode on Sell: the new product starts with that barcode.
    const p = newProduct()
    const code = params.get('barcode')
    if (code && looksLikeBarcode(code)) p.units[0].barcodes = [normalizeBarcode(code)]
    return p
  })
  if (!isNew && !existing) return <Page title={t('products.edit')}><p>…</p></Page>
  return <ProductForm key={id} isNew={isNew} initial={existing ?? fresh} existing={existing} />
}

const toUnitForm = (u: ProductUnit): UnitForm => ({ id: u.id, name: u.name, factor: String(u.factor), price: toPesoString(u.price), barcodes: u.barcodes ?? [] })

function ProductForm({ isNew, initial, existing }: { isNew: boolean; initial: Product; existing?: Product }) {
  const { t } = useTranslation()
  const { advanced } = useSettings()
  const navigate = useNavigate()
  const toast = useToast()

  const categories = useLiveQuery(async () => [...new Set((await db.products.toArray()).map((p) => p.category).filter(Boolean))].sort(), []) ?? []

  // `initial` only seeds the form; `existing` stays live so restocks show immediately.
  const [p, setP] = useState<Product>(initial)
  const [units, setUnits] = useState<UnitForm[]>(() => initial.units.map(toUnitForm))
  const [cost, setCost] = useState(() => toPesoString(initial.cost))
  const [startStock, setStartStock] = useState('')
  const [restockOpen, setRestockOpen] = useState(false)
  const [countOpen, setCountOpen] = useState(false)

  const set = (patch: Partial<Product>) => setP({ ...p, ...patch })
  const setUnit = (i: number, patch: Partial<UnitForm>) => setUnits(units.map((u, j) => (j === i ? { ...u, ...patch } : u)))
  const live = existing ?? p // stock comes from the DB so restocks show immediately

  const valid = p.name.trim() && toCentavos(units[0].price) > 0

  const save = async () => {
    const parsed: ProductUnit[] = units
      .filter((u, i) => i === 0 || (u.name.trim() && Number(u.factor) > 1))
      .map((u, i) => ({ id: u.id, name: u.name.trim(), factor: i === 0 ? 1 : Math.round(Number(u.factor)), price: toCentavos(u.price), barcodes: u.barcodes }))
    const product: Product = { ...p, name: p.name.trim(), category: p.category.trim(), units: parsed, cost: toCentavos(cost), stock: live.stock, notStocked: live.notStocked }
    await saveProduct(product)
    if (isNew && Number(startStock) > 0) await setStockCount(product.id, Math.round(Number(startStock)), 'Starting stock')
    toast(t('products.saved', { name: product.name }))
    navigate(-1)
  }

  const onPhoto = async (file?: File) => {
    if (file) set({ photo: await resizeImage(file) })
  }

  return (
    <Page title={isNew ? t('products.add') : t('products.edit')}>
      <div className="mb-4 flex items-center gap-3">
        <div className="w-28 shrink-0"><ProductImage photo={p.photo} name={p.name || '?'} /></div>
        <div className="grid flex-1 gap-2">
          <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-slate-300 bg-white px-4 font-bold">
            📷 {t('products.takePhoto')}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          {p.photo && <Button variant="ghost" onClick={() => set({ photo: undefined })}>{t('products.removePhoto')}</Button>}
        </div>
      </div>

      <Field label={t('products.name')}>
        <input className={inputClass} value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder={t('products.namePlaceholder')} />
      </Field>

      <Field label={t('products.price', { unit: units[0].name || t('products.unitDefault') })}>
        <input className={inputClass} inputMode="decimal" value={units[0].price} onChange={(e) => setUnit(0, { price: e.target.value })} placeholder="0" />
      </Field>

      {(advanced || units[0].barcodes.length > 0) && (
        <BarcodeField label={units.length > 1 ? t('scan.barcodesFor', { unit: units[0].name }) : t('scan.barcodes')} codes={units[0].barcodes} onChange={(barcodes) => setUnit(0, { barcodes })} />
      )}

        <Field label={t('products.cost', { unit: units[0].name || t('products.unitDefault') })} hint={t('products.costHint')}>
          <input className={inputClass} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
        </Field>
        {toCentavos(cost) > 0 && toCentavos(units[0].price) > 0 && (
          <p className="-mt-2 mb-4 font-bold text-green-700">{t('products.profitEach', { amount: peso(toCentavos(units[0].price) - toCentavos(cost)) })}</p>
        )}

      {isNew && (
        <Field label={t('products.startStock')} hint={t('products.startStockHint')}>
          <input className={inputClass} inputMode="numeric" value={startStock} onChange={(e) => setStartStock(e.target.value.replace(/\D/g, ''))} placeholder="0" />
        </Field>
      )}

      {!isNew && (
        <div className="mb-4 rounded-2xl bg-white p-4 shadow">
          <div className="font-bold text-slate-600">{t('products.stockNow')}</div>
          <div className={`mb-3 text-3xl font-extrabold ${isLow({ ...live, lowStock: p.lowStock }) ? 'text-red-700' : ''}`}>{stockLabel(live)}</div>
          {live.stock < 0 && <p className="-mt-2 mb-3 font-bold text-red-700">🔢 {t('products.belowZero')}</p>}
          <div className="-mt-2 mb-3 text-lg"><ExpiryNote product={live} /></div>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setRestockOpen(true)}>+ {t('products.addStock')}</Button>
            <Button variant="secondary" onClick={() => setCountOpen(true)}>🔢 {t('products.countStock')}</Button>
          </div>
        </div>
      )}

      {advanced && (
        <section className="mb-4 rounded-2xl border-2 border-slate-200 p-3">
          <h2 className="mb-3 text-xl font-extrabold">{t('products.advanced')}</h2>
          <Field label={t('products.baseUnit')} hint={t('products.baseUnitHint')}>
            <input className={inputClass} value={p.baseUnit} onChange={(e) => { set({ baseUnit: e.target.value }); setUnit(0, { name: e.target.value }) }} />
          </Field>
          <Field label={t('products.category')}>
            <input className={inputClass} list="cats" value={p.category} onChange={(e) => set({ category: e.target.value })} placeholder={t('products.categoryPlaceholder')} />
            <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label={t('products.expiry')} hint={t('products.expiryHint')}>
            <input type="date" className={inputClass} value={p.expiry ?? ''} onChange={(e) => set({ expiry: e.target.value || undefined })} />
          </Field>
          {p.expiry && <Button variant="ghost" className="-mt-3 mb-3" onClick={() => set({ expiry: undefined })}>✕ {t('products.clearDate')}</Button>}
          <Field label={t('products.lowStockAt')}>
            <input className={inputClass} inputMode="numeric" value={p.lowStock} onChange={(e) => set({ lowStock: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          </Field>
          <label className="mb-4 flex min-h-14 items-center gap-3 font-bold">
            <input type="checkbox" className="h-7 w-7" checked={p.favorite} onChange={(e) => set({ favorite: e.target.checked })} />
            ⭐ {t('products.favorite')}
          </label>

          <h3 className="mb-1 text-lg font-extrabold">{t('products.otherUnits')}</h3>
          <p className="mb-2 text-sm text-slate-600">{t('products.otherUnitsHint', { base: p.baseUnit })}</p>
          {units.slice(1).map((u, k) => {
            const i = k + 1
            return (
              <div key={u.id} className="unit-row mb-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-2">
                <div className="col-span-2 flex items-end gap-2">
                  <label className="flex-1"><span className="text-sm font-bold">{t('products.unitName')}</span><input className={inputClass} value={u.name} onChange={(e) => setUnit(i, { name: e.target.value })} placeholder="pack" /></label>
                  <Button variant="ghost" aria-label={t('common.remove')} onClick={() => setUnits(units.filter((_, j) => j !== i))}>✕ {t('common.remove')}</Button>
                </div>
                <label><span className="text-sm font-bold">{t('products.unitFactor', { base: p.baseUnit })}</span><input className={inputClass} inputMode="numeric" value={u.factor} onChange={(e) => setUnit(i, { factor: e.target.value.replace(/\D/g, '') })} /></label>
                <label><span className="text-sm font-bold">{t('products.unitPrice')}</span><input className={inputClass} inputMode="decimal" value={u.price} onChange={(e) => setUnit(i, { price: e.target.value })} /></label>
                <div className="col-span-2">
                  <BarcodeField label={t('scan.barcodesFor', { unit: u.name || '…' })} codes={u.barcodes} onChange={(barcodes) => setUnit(i, { barcodes })} />
                </div>
              </div>
            )
          })}
          <Button variant="secondary" className="w-full" onClick={() => setUnits([...units, { id: uid(), name: '', factor: '', price: '', barcodes: [] }])}>+ {t('products.addUnit')}</Button>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white p-3">
        <div className="mx-auto flex max-w-3xl gap-2">
          {!isNew && (
            <Button variant="secondary" onClick={async () => { await archiveProduct(p.id); toast(t('products.removed', { name: p.name }), () => archiveProduct(p.id, false)); navigate(-1) }}>
              🗑 {t('common.remove')}
            </Button>
          )}
          <Button className="flex-1 text-xl" disabled={!valid} onClick={save}>✓ {t('common.save')}</Button>
        </div>
      </div>

      {!isNew && restockOpen && <RestockModal product={live} onClose={() => setRestockOpen(false)} onSaved={async () => {
        // Add stock can change cost and expiry: copy them into the form so Save doesn't write the old values back.
        const fresh = await db.products.get(p.id)
        if (fresh) { setCost(toPesoString(fresh.cost)); setP((prev) => ({ ...prev, expiry: fresh.expiry })) }
      }} />}
      {!isNew && countOpen && <CountModal product={live} onClose={() => setCountOpen(false)} />}
    </Page>
  )
}

function RestockModal({ product, onClose, onSaved }: { product: Product; onClose: () => void; onSaved: () => Promise<void> }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [unit, setUnit] = useState(product.units[product.units.length - 1]) // default to the biggest unit
  const [qty, setQty] = useState('')
  const { advanced } = useSettings()
  const [cost, setCost] = useState('')
  const [expiry, setExpiry] = useState('')
  const n = Number(qty) || 0

  return (
    <Modal open onClose={onClose} title={`${t('products.addStock')}: ${product.name}`}>
      {product.units.length > 1 && (
        <div className="mb-3 grid grid-cols-3 gap-2">
          {product.units.map((u) => (
            <button key={u.id} onClick={() => setUnit(u)} className={`min-h-14 rounded-2xl border-2 font-bold ${unit.id === u.id ? 'border-green-700 bg-green-700 text-white' : 'border-slate-300 bg-white'}`}>{u.name}</button>
          ))}
        </div>
      )}
      <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-center">
        <div className="text-5xl font-extrabold">{n || 0} <span className="text-2xl">{unit.name}</span></div>
        {unit.factor > 1 && n > 0 && <div className="text-slate-600">= {n * unit.factor} {product.baseUnit}</div>}
      </div>
      <AmountPad allowDecimal={false} value={qty} onChange={setQty} />
      <div className="mt-3">
        <Field label={t('products.restockCost', { unit: unit.name })} hint={t('products.restockCostHint')}>
          <input className={inputClass} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
        </Field>
      </div>
      {advanced && (
        <Field label={t('products.batchExpiry')}>
          <input type="date" className={inputClass} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </Field>
      )}
      <Button className="mt-3 w-full text-xl" disabled={n <= 0} onClick={async () => {
        await restock(product.id, n, unit, toCentavos(cost) || undefined, expiry || undefined)
        toast(t('products.stockAdded', { qty: n, unit: unit.name }))
        await onSaved()
        onClose()
      }}>✓ {t('common.save')}</Button>
    </Modal>
  )
}

function CountModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [value, setValue] = useState('')
  return (
    <Modal open onClose={onClose} title={t('products.countStock')}>
      <p className="mb-2 text-lg">{t('products.countHint', { unit: product.baseUnit })}</p>
      <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-right text-5xl font-extrabold">{value || '0'} <span className="text-2xl">{product.baseUnit}</span></div>
      <AmountPad allowDecimal={false} value={value} onChange={setValue} />
      <Button className="mt-3 w-full text-xl" disabled={value === ''} onClick={async () => {
        const before = product.stock
        await setStockCount(product.id, Number(value))
        toast(t('products.countSaved'), () => setStockCount(product.id, before, 'Undo count'))
        onClose()
      }}>✓ {t('common.save')}</Button>
    </Modal>
  )
}

/** "Expires in 3 days" / "Expired Dec 1, 2026", shown only when the product is within the warning window. */
function ExpiryNote({ product }: { product: Product }) {
  const { t } = useTranslation()
  if (!product.expiry || !expiresSoon(product)) return null
  const days = daysUntil(product.expiry)
  const text = days < 0 ? t('products.expired', { date: formatDate(product.expiry) }) : days === 0 ? t('products.expiresToday') : t('products.expiresIn', { count: days })
  return <div className={`font-bold ${days <= 0 ? 'text-red-700' : 'text-amber-800'}`}>⏰ {text}</div>
}

/** The barcodes of one unit: shown as chips with a remove button, plus a box to type one or a camera scan. */
function BarcodeField({ label, codes, onChange }: { label: string; codes: string[]; onChange: (codes: string[]) => void }) {
  const { t } = useTranslation()
  const [typed, setTyped] = useState('')
  const [scanning, setScanning] = useState(false)
  const add = (raw: string) => {
    const code = normalizeBarcode(raw)
    if (code && !codes.includes(code)) onChange([...codes, code])
    setTyped('')
    setScanning(false)
  }
  return (
    <div className="mb-4">
      <span className="mb-1 block font-bold">{label}</span>
      {codes.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {codes.map((c) => (
            <li key={c} className="flex items-center gap-1 rounded-xl bg-slate-200 pl-3 font-mono text-lg">
              {c}
              <button type="button" className="min-h-12 min-w-12 rounded-xl text-xl" aria-label={t('scan.removeBarcode', { code: c })} onClick={() => onChange(codes.filter((x) => x !== c))}>✕</button>
            </li>
          ))}
        </ul>
      )}
      <input className={`${inputClass} mb-2`} inputMode="numeric" aria-label={label} placeholder="4800…" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 14))}
        onKeyDown={(e) => { if (e.key === 'Enter' && looksLikeBarcode(typed)) { e.preventDefault(); add(typed) } }} />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={!looksLikeBarcode(typed)} onClick={() => add(typed)}>+ {t('scan.addBarcode')}</Button>
        <Button variant="secondary" onClick={() => setScanning(true)}>📷 {t('scan.scan')}</Button>
      </div>
      <span className="mt-1 block text-sm text-slate-600">{t('scan.barcodeHint')}</span>
      {scanning && <BarcodeScanner onCode={add} onClose={() => setScanning(false)} />}
    </div>
  )
}
