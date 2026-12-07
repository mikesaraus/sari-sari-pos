import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db, type Customer, type PaymentMethod, type Product, type ProductUnit, type SaleItem } from '../lib/db'
import { addCustomer, assignBarcode, cartTotal, completeSale, removeBarcode, voidSale } from '../lib/actions'
import { findBarcode, looksLikeBarcode, normalizeBarcode } from '../lib/barcode'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { peso, toCentavos } from '../lib/money'
import { useSettings } from '../lib/settings'
import { AmountDisplay, AmountPad, Button, Modal, Page, ProductImage, inputClass } from '../components/ui'
import { useToast } from '../lib/toast'
import { useWide } from '../lib/useWide'

type CartLine = SaleItem & { key: string }

const NO_PRODUCTS: Product[] = [] // stable while loading, so the memos below don't rerun
const CART_KEY = 'cart'
const loadCart = (): CartLine[] => {
  try { return JSON.parse(sessionStorage.getItem(CART_KEY) || '[]') } catch { return [] }
}

const BILLS = [20, 50, 100, 200, 500, 1000]

export default function Sell() {
  const { t } = useTranslation()
  const { advanced } = useSettings()
  const toast = useToast()
  const wide = useWide()

  const [cart, setCart] = useState<CartLine[]>(loadCart)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [unitPick, setUnitPick] = useState<Product | null>(null)
  const [showCart, setShowCart] = useState(false)
  const [showOther, setShowOther] = useState(false)
  const [showPay, setShowPay] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [unknownCode, setUnknownCode] = useState('')
  const [qtyKey, setQtyKey] = useState('') // cart line whose quantity is being typed

  useEffect(() => { sessionStorage.setItem(CART_KEY, JSON.stringify(cart)) }, [cart])

  const loaded = useLiveQuery(() => db.products.filter((p) => !p.archived).toArray(), [])
  const products = loaded ?? NO_PRODUCTS
  const categories = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(), [products])
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products
      .filter((p) => (!q || p.name.toLowerCase().includes(q)) && (!category || p.category === category))
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || Number(!!a.notStocked) - Number(!!b.notStocked) || a.name.localeCompare(b.name)) // not stocked yet go last
  }, [products, search, category])

  // Base units of each product in the cart, to flag lines that go past the recorded stock (the sale is still allowed).
  const inCartBase = new Map<string, number>()
  for (const l of cart) if (l.productId) inCartBase.set(l.productId, (inCartBase.get(l.productId) ?? 0) + l.qty * l.factor)
  const overStock = (l: CartLine) => {
    const p = l.productId ? products.find((x) => x.id === l.productId) : undefined
    return p && (inCartBase.get(p.id) ?? 0) > p.stock ? p : undefined
  }

  const total = cartTotal(cart)
  const count = cart.reduce((s, l) => s + l.qty, 0)

  const add = (p: Product, u: ProductUnit) => {
    const key = `${p.id}:${u.id}`
    setCart((c) => {
      const existing = c.find((l) => l.key === key)
      if (existing) return c.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
      return [...c, { key, productId: p.id, name: p.name, unitName: u.name, factor: u.factor, qty: 1, price: u.price, cost: p.cost * u.factor }]
    })
    setUnitPick(null)
  }

  const tapProduct = (p: Product) => (p.units.length > 1 ? setUnitPick(p) : add(p, p.units[0]))

  /** A scanned or typed barcode: add the matching unit, or ask which product it is. */
  const onBarcode = (raw: string) => {
    setScanning(false)
    if (!loaded) return // products still loading: don't mistake a known code for a new one
    const hit = findBarcode(products, raw)
    if (hit) {
      add(hit.product, hit.unit)
      navigator.vibrate?.(40)
    } else {
      setUnknownCode(normalizeBarcode(raw))
    }
  }
  const onBarcodeRef = useRef(onBarcode)
  useEffect(() => { onBarcodeRef.current = onBarcode })

  // USB/Bluetooth scanners type the digits very fast and press Enter. Listen when no box or popup has focus.
  useEffect(() => {
    let buffer = ''
    let last = 0
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, select') || document.querySelector('[role="dialog"]')) return
      const t = performance.now()
      if (t - last > 100) buffer = ''
      last = t
      if (e.key === 'Enter') {
        if (looksLikeBarcode(buffer)) {
          e.preventDefault() // don't also "click" the product tile that has focus
          onBarcodeRef.current(buffer)
        }
        buffer = ''
      } else if (/^\d$/.test(e.key)) {
        buffer += e.key
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const changeQty = (key: string, delta: number) =>
    setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0))

  /** A typed quantity (e.g. 20 for a bulk buy). 0 removes the line, like − does (an Undo toast would sit under the open cart). */
  const setQty = (key: string, qty: number) => {
    const next = cart.map((l) => (l.key === key ? { ...l, qty } : l)).filter((l) => l.qty > 0)
    setCart(next)
    setQtyKey('')
    if (!next.length) setShowCart(false)
  }
  const qtyLine = cart.find((l) => l.key === qtyKey)

  const finish = async (payment: PaymentMethod, cashReceived?: number, customer?: Customer) => {
    const sale = await completeSale({ items: cart.map(({ key: _k, ...i }) => i), payment, cashReceived, customerId: customer?.id })
    const previousCart = cart
    setCart([])
    setShowPay(false)
    setShowCart(false)
    const msg = payment === 'utang' ? t('sell.savedUtang', { amount: peso(sale.total), name: customer?.name }) : t('sell.saved', { amount: peso(sale.total) })
    toast(msg, async () => { await voidSale(sale.id); setCart(previousCart) })
  }

  const clearCart = () => { const prev = cart; setCart([]); setShowCart(false); toast(t('sell.cleared'), () => setCart(prev)) }

  // The cart's item rows: in a popup on phones, and in the side panel on tablets and computers.
  const cartLines = (
    <ul className="mb-3 divide-y">
      {cart.map((l) => (
        <li key={l.key} className="flex items-center gap-2 py-2">
          <div className="min-w-0 flex-1 break-words">
            <div className="font-bold">{l.name}</div>
            <div className="text-slate-600">{peso(l.price)} / {l.unitName}</div>
            {(() => { const p = overStock(l); return p && <div className="text-sm font-bold text-amber-800">⚠️ {t('sell.stockLow', { stock: Math.max(0, p.stock), unit: p.baseUnit })}</div> })()}
          </div>
          <Button variant="secondary" className="w-14 text-2xl" onClick={() => changeQty(l.key, -1)} aria-label={t('sell.less')}>−</Button>
          <button onClick={() => setQtyKey(l.key)} aria-label={t('sell.qtyEdit', { name: l.name })}
            className="min-h-14 min-w-14 rounded-xl border-2 border-dashed border-slate-400 bg-white px-2 text-center text-2xl font-extrabold tabular-nums active:bg-slate-200">
            {l.qty}
          </button>
          <Button variant="secondary" className="w-14 text-2xl" onClick={() => changeQty(l.key, 1)} aria-label={t('sell.more')}>+</Button>
        </li>
      ))}
    </ul>
  )

  return (
    <Page title={t('nav.sell')} wide="full">
      <div className="lg:flex lg:items-start lg:gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex gap-2">
            <input className={inputClass} placeholder={`🔍 ${t('sell.search')}`} value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && looksLikeBarcode(search)) { onBarcode(search.trim()); setSearch('') } }} />
            {advanced && <Button variant="secondary" className="shrink-0" onClick={() => setScanning(true)}>📷 {t('scan.scan')}</Button>}
          </div>

          {advanced && categories.length > 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {['', ...categories].map((c) => (
                <button key={c || 'all'} onClick={() => setCategory(c)} className={`min-h-12 shrink-0 rounded-full border-2 px-4 font-bold ${category === c ? 'border-green-700 bg-green-700 text-white' : 'border-slate-300 bg-white'}`}>
                  {c || t('sell.all')}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            <button onClick={() => setShowOther(true)} className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-400 bg-white p-2 active:bg-slate-100">
              <span className="text-4xl">✏️</span>
              <span className="mt-1 text-center font-bold leading-tight">{t('sell.otherAmount')}</span>
            </button>
            {shown.map((p) => {
              const inCart = cart.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0)
              return (
                <button key={p.id} onClick={() => tapProduct(p)} className="relative flex flex-col rounded-2xl bg-white p-2 text-left shadow active:scale-95">
                  <ProductImage photo={p.photo} name={p.name} />
                  <span className="mt-1 line-clamp-2 text-base font-bold leading-tight">{p.name}</span>
                  <span className="text-lg font-extrabold text-green-700">{peso(p.units[0].price)}{p.units.length > 1 && '+'}</span>
                  {p.stock <= 0 && !p.notStocked && <span className="absolute left-1 top-1 rounded-lg bg-red-600 px-2 text-sm font-bold text-white">{t('sell.out')}</span>}
                  {inCart > 0 && <span className="absolute right-1 top-1 flex h-9 min-w-9 items-center justify-center rounded-full bg-green-700 px-2 text-lg font-extrabold text-white">{inCart}</span>}
                </button>
              )
            })}
          </div>
          {products.length === 0 && <p className="mt-6 text-center text-lg text-slate-600">{t('sell.noProducts')}</p>}
        </div>

        {/* Tablets and computers: the cart is always open beside the products */}
        {wide && <aside aria-label={t('sell.cart')} className="sticky top-20 flex max-h-[calc(100dvh-6rem)] w-[22rem] shrink-0 flex-col rounded-2xl bg-white p-3 shadow">
          <h2 className="text-2xl font-extrabold">🧺 {t('sell.cart')}</h2>
          {cart.length === 0 ? <p className="py-6 text-center text-lg text-slate-600">{t('sell.cartEmpty')}</p> : (
            <>
              <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">{cartLines}</div>
              <div className="mb-3 flex justify-between border-t pt-2 text-2xl font-extrabold"><span>{t('sell.total')}</span><span className="tabular-nums">{peso(total)}</span></div>
              <Button className="mb-2 w-full text-2xl" onClick={() => setShowPay(true)}>{t('sell.pay')} {peso(total)}</Button>
              <Button variant="secondary" className="w-full" onClick={clearCart}>🗑 {t('sell.clear')}</Button>
            </>
          )}
        </aside>}
      </div>

      {/* Phones: sticky cart bar (the side panel above takes its place on wide screens) */}
      {!wide && cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
          <div className="mx-auto flex max-w-3xl gap-2">
            <Button variant="secondary" className="text-lg" onClick={() => setShowCart(true)}>🧺 {count}</Button>
            <Button className="flex-1 text-2xl" onClick={() => setShowPay(true)}>{t('sell.pay')} {peso(total)}</Button>
          </div>
        </div>
      )}

      {/* Choose unit: pack vs piece (tingi) */}
      <Modal open={!!unitPick} onClose={() => setUnitPick(null)} title={unitPick?.name ?? ''}>
        <div className="grid gap-2">
          {unitPick?.units.map((u) => (
            <Button key={u.id} variant="secondary" className="flex justify-between text-2xl" onClick={() => add(unitPick, u)}>
              <span>1 {u.name}</span><span className="text-green-700">{peso(u.price)}</span>
            </Button>
          ))}
        </div>
      </Modal>

      <Modal open={showCart && !wide} onClose={() => setShowCart(false)} title={t('sell.cart')}>
        {cartLines}
        <div className="mb-3 flex justify-between text-2xl font-extrabold"><span>{t('sell.total')}</span><span>{peso(total)}</span></div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={clearCart}>🗑 {t('sell.clear')}</Button>
          <Button onClick={() => { setShowCart(false); setShowPay(true) }}>{t('sell.pay')}</Button>
        </div>
      </Modal>

      {qtyLine && <QtyPad line={qtyLine} onClose={() => setQtyKey('')} onSet={(n) => setQty(qtyLine.key, n)} />}

      {showOther && <OtherAmount onClose={() => setShowOther(false)} onAdd={(amount, note) => {
        setCart((c) => [...c, { key: crypto.randomUUID(), productId: null, name: note || t('sell.otherAmount'), unitName: '-', factor: 1, qty: 1, price: amount, cost: 0 }])
        setShowOther(false)
      }} />}

      {showPay && <PayModal total={total} onClose={() => setShowPay(false)} onFinish={finish} />}

      {scanning && <BarcodeScanner onCode={onBarcode} onClose={() => setScanning(false)} />}

      {unknownCode && <AssignBarcode code={unknownCode} products={products} onClose={() => setUnknownCode('')} onPick={async (p, u) => {
        await assignBarcode(p.id, u.id, unknownCode)
        add(p, u)
        setUnknownCode('')
        toast(t('scan.saved', { name: u.id === p.units[0].id ? p.name : `${p.name} (${u.name})` }), () => removeBarcode(p.id, unknownCode))
      }} />}
    </Page>
  )
}

/** A barcode the store hasn't seen: pick the product (and unit) once, and it is remembered. */
function AssignBarcode({ code, products, onPick, onClose }: { code: string; products: Product[]; onPick: (p: Product, u: ProductUnit) => void; onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<Product | null>(null)
  const query = q.trim().toLowerCase()
  const list = products
    .filter((p) => p.name.toLowerCase().includes(query))
    .sort((a, b) => Number(!!a.notStocked) - Number(!!b.notStocked) || a.name.localeCompare(b.name))
  return (
    <Modal open onClose={onClose} title={t('scan.newTitle')}>
      <p className="mb-2 text-center font-mono text-2xl tracking-wider">{code}</p>
      {picked ? (
        <>
          <p className="mb-2 text-lg font-bold">{t('scan.whichUnit')}</p>
          <div className="grid gap-2">
            {picked.units.map((u) => (
              <Button key={u.id} variant="secondary" className="flex justify-between text-2xl" onClick={() => onPick(picked, u)}>
                <span>1 {u.name}</span><span className="text-green-700">{peso(u.price)}</span>
              </Button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mb-2 text-lg">{t('scan.which')}</p>
          <input className={`${inputClass} mb-2`} placeholder={`🔍 ${t('scan.search')}`} value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="mb-3 grid max-h-72 gap-2 overflow-y-auto">
            {list.map((p) => (
              <button key={p.id} onClick={() => (p.units.length > 1 ? setPicked(p) : onPick(p, p.units[0]))} className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-slate-300 bg-white p-2 text-left active:bg-slate-100">
                <ProductImage photo={p.photo} name={p.name} className="!w-12 shrink-0" />
                <span className="min-w-0 flex-1 text-lg font-bold">{p.name}</span>
              </button>
            ))}
          </div>
          <Button variant="warning" className="w-full" onClick={() => navigate(`/products/new?barcode=${code}`)}>+ {t('scan.newProduct')}</Button>
        </>
      )}
    </Modal>
  )
}

/** Mounted only while open, so it always starts empty. */
function QtyPad({ line, onClose, onSet }: { line: CartLine; onClose: () => void; onSet: (qty: number) => void }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('') // starts empty, so typing 20 doesn't become 120
  const qty = value === '' ? line.qty : parseInt(value, 10)
  return (
    <Modal open onClose={onClose} title={t('sell.qtyTitle')}>
      <div className="mb-3 rounded-2xl bg-slate-100 p-3">
        <div className="font-bold">{line.name}</div>
        <div className="flex items-baseline justify-between gap-2">
          <span className={`text-5xl font-extrabold tabular-nums ${value === '' ? 'text-slate-400' : ''}`} data-testid="qty-value">{qty}</span>
          <span className="text-right text-lg text-slate-600">× {peso(line.price)} = <b className="text-slate-900">{peso(qty * line.price)}</b></span>
        </div>
      </div>
      <AmountPad allowDecimal={false} value={value} onChange={(v) => setValue(v.slice(0, 5))} />
      <Button className="mt-3 w-full text-xl" disabled={value === ''} onClick={() => onSet(qty)}>✓ {t('sell.qtyDone')}</Button>
    </Modal>
  )
}

function OtherAmount({ onClose, onAdd }: { onClose: () => void; onAdd: (amount: number, note: string) => void }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')
  return (
    <Modal open onClose={onClose} title={t('sell.otherAmount')}>
      <input className={`${inputClass} mb-3`} placeholder={t('sell.otherNote')} value={note} onChange={(e) => setNote(e.target.value)} />
      <AmountDisplay value={value} />
      <AmountPad value={value} onChange={setValue} />
      <Button className="mt-3 w-full text-xl" disabled={!toCentavos(value)} onClick={() => onAdd(toCentavos(value), note.trim())}>+ {t('sell.addToCart')}</Button>
    </Modal>
  )
}

function PayModal({ total, onClose, onFinish }: { total: number; onClose: () => void; onFinish: (m: PaymentMethod, cash?: number, c?: Customer) => Promise<void> }) {
  const { t } = useTranslation()
  const { settings } = useSettings()
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [received, setReceived] = useState(0) // centavos
  const [typing, setTyping] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [customerSearch, setCustomerSearch] = useState('')

  const customers = useLiveQuery(() => db.customers.orderBy('name').filter((c) => !c.archived).toArray(), []) ?? []
  const matches = customers.filter((c) => c.name.toLowerCase().includes(customerSearch.trim().toLowerCase()))
  const cash = typing ? toCentavos(typed) : received
  const change = cash - total

  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    try { await fn() } finally { setBusy(false) }
  }

  const methods: [PaymentMethod, string, string][] = [['cash', '💵', t('pay.cash')], ['gcash', '📱', t('pay.gcash')], ['utang', '📒', t('pay.utang')]]

  return (
    <Modal open onClose={onClose} title={`${t('sell.total')}: ${peso(total)}`}>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {methods.map(([m, icon, label]) => (
          <button key={m} onClick={() => setMethod(m)} className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 px-1 text-lg font-bold ${method === m ? 'border-green-700 bg-green-700 text-white' : 'border-slate-300 bg-white'}`}>
            <span aria-hidden>{icon}</span>{label}
          </button>
        ))}
      </div>

      {method === 'cash' && (
        <>
          <p className="mb-2 font-bold">{t('pay.received')}</p>
          {typing ? (
            <>
              <AmountDisplay value={typed} />
              <AmountPad value={typed} onChange={setTyped} />
            </>
          ) : (
            <>
              <div className="mb-2 grid grid-cols-3 gap-2">
                {BILLS.map((b) => (
                  <Button key={b} variant="secondary" className="!px-1 text-2xl" onClick={() => setReceived((r) => r + b * 100)}>₱{b}</Button>
                ))}
              </div>
              <div className="mb-3 grid grid-cols-3 gap-2">
                <Button variant="secondary" onClick={() => setReceived(total)}>{t('pay.exact')}</Button>
                <Button variant="secondary" onClick={() => { setTyping(true); setTyped('') }}>⌨️ {t('pay.type')}</Button>
                <Button variant="secondary" onClick={() => setReceived(0)}>{t('pay.reset')}</Button>
              </div>
              <div className="mb-2 text-right text-xl">{t('pay.received')}: <b className="tabular-nums">{peso(received)}</b></div>
            </>
          )}
          <div className={`my-3 rounded-2xl p-4 text-center ${change >= 0 && cash > 0 ? 'bg-green-100' : 'bg-slate-100'}`}>
            <div className="text-xl font-bold">{t('pay.change')}</div>
            <div className="text-6xl font-extrabold tabular-nums">{cash > 0 && change >= 0 ? peso(change) : '—'}</div>
            {cash > 0 && change < 0 && <div className="text-lg font-bold text-red-700">{t('pay.short', { amount: peso(-change) })}</div>}
          </div>
          <Button className="w-full text-2xl" disabled={busy || (cash > 0 && change < 0)} onClick={() => run(() => onFinish('cash', cash || total))}>
            ✓ {t('pay.done')}
          </Button>
        </>
      )}

      {method === 'gcash' && (
        <>
          {settings.gcashQr ? (
            <img src={settings.gcashQr} alt="GCash QR" className="mx-auto mb-2 max-h-80 rounded-xl" />
          ) : (
            <p className="mb-3 rounded-xl bg-slate-100 p-3">{t('pay.noQr')}</p>
          )}
          {settings.gcashName && <p className="mb-3 text-center text-lg font-bold">{settings.gcashName}</p>}
          <p className="mb-3 text-center text-lg">{t('pay.gcashCheck', { amount: peso(total) })}</p>
          <Button className="w-full text-2xl" disabled={busy} onClick={() => run(() => onFinish('gcash'))}>✓ {t('pay.paid')}</Button>
        </>
      )}

      {method === 'utang' && (
        <>
          <input className={`${inputClass} mb-2`} placeholder={`🔍 ${t('pay.customerSearch')}`} value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
          <div className="mb-2 grid max-h-72 gap-2 overflow-y-auto">
            {matches.map((c) => (
              <Button key={c.id} variant="secondary" disabled={busy} className="flex justify-between text-lg" onClick={() => run(() => onFinish('utang', undefined, c))}>
                <span>{c.name}</span><span className="text-red-700">{peso(c.balance)}</span>
              </Button>
            ))}
          </div>
          {customerSearch.trim() && !customers.some((c) => c.name.toLowerCase() === customerSearch.trim().toLowerCase()) && (
            <Button variant="warning" disabled={busy} className="w-full text-lg" onClick={() => run(async () => onFinish('utang', undefined, await addCustomer(customerSearch)))}>
              + {t('pay.newCustomer', { name: customerSearch.trim() })}
            </Button>
          )}
          {!customerSearch && customers.length === 0 && <p className="text-slate-600">{t('pay.typeName')}</p>}
        </>
      )}
    </Modal>
  )
}
