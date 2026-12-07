import { db, uid, now, ALL_TABLES, type CartLine, type Centavos, type Customer, type OpenOrder, type Expense, type PaymentMethod, type Product, type ProductUnit, type Sale, type SaleItem } from './db'
import { itemsProfit } from './profit'
import { soonest } from './expiry'
import { normalizeBarcode } from './barcode'

/* ---------------- Products ---------------- */

export function newProduct(): Product {
  const t = now()
  return {
    id: uid(), name: '', category: '', baseUnit: 'piece',
    units: [{ id: uid(), name: 'piece', factor: 1, price: 0 }],
    stock: 0, cost: 0, lowStock: 5, favorite: false, archived: false, createdAt: t, updatedAt: t,
  }
}

/** Each barcode belongs to one product unit: take these codes off every other product. */
async function releaseBarcodes(codes: string[], keepProductId: string) {
  if (!codes.length) return
  const others = await db.products.filter((p) => p.id !== keepProductId && p.units.some((u) => u.barcodes?.some((b) => codes.includes(b)))).toArray()
  for (const o of others) {
    const units = o.units.map((u) => ({ ...u, barcodes: u.barcodes?.filter((b) => !codes.includes(b)) }))
    await db.products.update(o.id, { units, updatedAt: now() })
  }
}

export async function saveProduct(p: Product) {
  // Keep the base unit first and in sync with baseUnit. Barcodes are normalized, and each one is kept on one unit only.
  const seen = new Set<string>()
  const units: ProductUnit[] = p.units.map((u, i) => {
    const barcodes = (u.barcodes ?? []).map(normalizeBarcode).filter((b) => b && !seen.has(b) && seen.add(b))
    return { ...(i === 0 ? { ...u, name: p.baseUnit, factor: 1 } : u), barcodes: barcodes.length ? barcodes : undefined }
  })
  await db.transaction('rw', db.products, async () => {
    await releaseBarcodes([...seen], p.id)
    await db.products.put({ ...p, units, updatedAt: now() })
  })
}

/** Remember a scanned barcode for a product unit (taking it off any other product). */
export async function assignBarcode(productId: string, unitId: string, raw: string) {
  const code = normalizeBarcode(raw)
  await db.transaction('rw', db.products, async () => {
    const p = await db.products.get(productId)
    if (!p || !code) return
    await releaseBarcodes([code], productId)
    const units = p.units.map((u) => ({
      ...u,
      barcodes: u.id === unitId ? [...new Set([...(u.barcodes ?? []), code])] : u.barcodes?.filter((b) => b !== code),
    }))
    await db.products.update(productId, { units, updatedAt: now() })
  })
}

/** Undo assignBarcode. */
export async function removeBarcode(productId: string, raw: string) {
  const code = normalizeBarcode(raw)
  await db.transaction('rw', db.products, async () => {
    const p = await db.products.get(productId)
    if (!p) return
    await db.products.update(productId, { units: p.units.map((u) => ({ ...u, barcodes: u.barcodes?.filter((b) => b !== code) })), updatedAt: now() })
  })
}

export async function archiveProduct(id: string, archived = true) {
  await db.products.update(id, { archived, updatedAt: now() })
}

/**
 * Add the starter catalog with stock 0, skipping names the store already has (removed ones too).
 * Starter products the store already has, with no barcode yet, get the catalog barcode.
 * A barcode already used by another product is never taken. Returns the new ids (for Undo) and how many got a barcode.
 */
export async function addStarterProducts(): Promise<{ added: string[]; barcoded: number }> {
  // Loaded only when needed, so the catalog and its pictures stay out of the main bundle.
  const [{ CATALOG }, { ICONS }, { CATALOG_BARCODES }] = await Promise.all([import('./catalog'), import('./catalogIcons'), import('./catalogBarcodes')])
  return db.transaction('rw', db.products, async () => {
    const all = await db.products.toArray()
    const byName = new Map(all.map((p) => [p.name.trim().toLowerCase(), p]))
    const used = new Set(all.flatMap((p) => p.units.flatMap((u) => u.barcodes ?? [])))
    const takeCode = (name: string) => {
      const code = CATALOG_BARCODES[name]
      if (!code || used.has(code)) return undefined
      used.add(code)
      return code
    }
    const t = now()
    let barcoded = 0
    for (const c of CATALOG) {
      const p = byName.get(c.name.toLowerCase())
      if (!p || p.units.some((u) => u.barcodes?.length)) continue
      const code = takeCode(c.name)
      if (!code) continue
      await db.products.update(p.id, { units: p.units.map((u, i) => (i === 0 ? { ...u, barcodes: [code] } : u)), updatedAt: t })
      barcoded++
    }
    const rows: Product[] = CATALOG.filter((c) => !byName.has(c.name.toLowerCase())).map((c) => {
      const code = takeCode(c.name)
      return {
        id: uid(), name: c.name, category: c.category, photo: ICONS[c.icon], baseUnit: c.unit,
        units: [{ id: uid(), name: c.unit, factor: 1, price: c.price, ...(code ? { barcodes: [code] } : {}) }, ...(c.pack ? [{ id: uid(), ...c.pack }] : [])],
        stock: 0, cost: 0, lowStock: 5, favorite: false, archived: false, notStocked: true, createdAt: t, updatedAt: t,
      }
    })
    await db.products.bulkAdd(rows)
    return { added: rows.map((r) => r.id), barcoded }
  })
}

/** Undo addStarterProducts: delete the ones that were never stocked or sold since. */
export async function removeStarterProducts(ids: string[]) {
  await db.transaction('rw', db.products, async () => {
    const rows = await db.products.bulkGet(ids)
    await db.products.bulkDelete(rows.filter((p) => p?.notStocked).map((p) => p!.id))
  })
}

/**
 * Add stock. qty is in `unit`; costPerUnit (optional) is what was paid per `unit`.
 * expiry (optional, 'YYYY-MM-DD') is this batch's date: the product keeps the soonest date still on
 * the shelf, or takes the new date if the shelf was empty.
 */
export async function restock(productId: string, qty: number, unit: ProductUnit, costPerUnit?: Centavos, expiry?: string) {
  const base = qty * unit.factor
  await db.transaction('rw', db.products, db.stockMoves, async () => {
    const p = await db.products.get(productId)
    if (!p) return
    const unitCost = costPerUnit ? Math.round(costPerUnit / unit.factor) : undefined
    await db.products.update(productId, {
      stock: p.stock + base,
      cost: unitCost ?? p.cost,
      expiry: expiry ? (p.stock > 0 ? soonest(p.expiry, expiry) : expiry) : p.expiry,
      notStocked: undefined,
      updatedAt: now(),
    })
    await db.stockMoves.add({ id: uid(), productId, type: 'restock', qty: base, unitCost, createdAt: now(), updatedAt: now() })
  })
}

/** Set stock to an exact counted amount (base units). */
export async function setStockCount(productId: string, counted: number, note = 'Count') {
  await db.transaction('rw', db.products, db.stockMoves, async () => {
    const p = await db.products.get(productId)
    if (!p) return
    const diff = counted - p.stock
    if (diff === 0 && !p.notStocked) return
    await db.products.update(productId, { stock: counted, notStocked: undefined, updatedAt: now() })
    if (diff) await db.stockMoves.add({ id: uid(), productId, type: 'adjust', qty: diff, note, createdAt: now(), updatedAt: now() })
  })
}

/* ---------------- Sales ---------------- */

export interface CompleteSaleInput {
  items: SaleItem[]
  payment: PaymentMethod
  cashReceived?: Centavos
  customerId?: string
}

export const cartTotal = (items: SaleItem[]) => items.reduce((s, i) => s + i.price * i.qty, 0)

export async function completeSale(input: CompleteSaleInput): Promise<Sale> {
  const t = now()
  const total = cartTotal(input.items)
  const profit = itemsProfit(input.items)
  const sale: Sale = {
    id: uid(), items: input.items, total, profit, payment: input.payment,
    cashReceived: input.cashReceived, customerId: input.customerId, voided: false, createdAt: t, updatedAt: t,
  }
  await db.transaction('rw', [db.sales, db.products, db.stockMoves, db.customers, db.utang], async () => {
    await db.sales.add(sale)
    for (const item of input.items) {
      if (!item.productId) continue
      const p = await db.products.get(item.productId)
      if (!p) continue
      const base = item.qty * item.factor
      await db.products.update(p.id, { stock: p.stock - base, notStocked: undefined, updatedAt: t })
      await db.stockMoves.add({ id: uid(), productId: p.id, type: 'sale', qty: -base, refId: sale.id, createdAt: t, updatedAt: t })
    }
    if (input.payment === 'utang' && input.customerId) {
      await chargeUtang(input.customerId, total, sale.id)
    }
  })
  return sale
}

/* ---------------- Open orders (unpaid carts) ---------------- */

/** "Order 1", "Order 2"…: the lowest number not already used by an open order. */
async function nextOrderLabel(label: (n: number) => string) {
  const used = new Set((await db.openOrders.toArray()).map((o) => o.label))
  let n = 1
  while (used.has(label(n))) n++
  return label(n)
}

/**
 * Change the items of open order `id`, creating it if it doesn't exist yet (an empty cart is not saved).
 * One transaction per change, so fast taps or scans never lose an item.
 */
export async function editOrder(id: string, change: (items: CartLine[]) => CartLine[], label: (n: number) => string) {
  await db.transaction('rw', db.openOrders, async () => {
    const t = now()
    const order = await db.openOrders.get(id)
    if (order) return void (await db.openOrders.update(id, { items: change(order.items), updatedAt: t }))
    const items = change([])
    if (items.length) await db.openOrders.add({ id, label: await nextOrderLabel(label), items, createdAt: t, updatedAt: t })
  })
}

/** Name an order, e.g. "Table 2". Creates an empty order if it isn't saved yet, so a table can be named before ordering. */
export async function renameOrder(id: string, name: string) {
  const label = name.trim()
  if (!label) return
  await db.transaction('rw', db.openOrders, async () => {
    const t = now()
    if (await db.openOrders.get(id)) await db.openOrders.update(id, { label, updatedAt: t })
    else await db.openOrders.add({ id, label, items: [], createdAt: t, updatedAt: t })
  })
}

/** Remove an unpaid order. Returns it, for Undo (restoreOrder). */
export async function closeOrder(id: string): Promise<OpenOrder | undefined> {
  return db.transaction('rw', db.openOrders, async () => {
    const order = await db.openOrders.get(id)
    if (order) await db.openOrders.delete(id)
    return order
  })
}

export async function restoreOrder(order: OpenOrder) {
  await db.openOrders.put({ ...order, updatedAt: now() })
}

/** Pay an open order: save the sale and close the order, together. */
export async function payOrder(orderId: string, input: Omit<CompleteSaleInput, 'items'>) {
  return db.transaction('rw', [db.openOrders, db.sales, db.products, db.stockMoves, db.customers, db.utang], async () => {
    const order = await db.openOrders.get(orderId)
    if (!order?.items.length) throw new Error('Nothing to pay')
    const sale = await completeSale({ ...input, items: order.items.map(({ key: _k, ...item }) => item) })
    await db.openOrders.delete(orderId)
    return { sale, order }
  })
}

/** Undo a sale: put stock back and remove the utang charge. */
export async function voidSale(saleId: string) {
  await db.transaction('rw', [db.sales, db.products, db.stockMoves, db.customers, db.utang], async () => {
    const sale = await db.sales.get(saleId)
    if (!sale || sale.voided) return
    const t = now()
    await db.sales.update(saleId, { voided: true, updatedAt: t })
    for (const item of sale.items) {
      if (!item.productId) continue
      const p = await db.products.get(item.productId)
      if (!p) continue
      const base = item.qty * item.factor
      await db.products.update(p.id, { stock: p.stock + base, updatedAt: t })
      await db.stockMoves.add({ id: uid(), productId: p.id, type: 'void', qty: base, refId: saleId, createdAt: t, updatedAt: t })
    }
    if (sale.payment === 'utang' && sale.customerId) {
      const entry = await db.utang.where('customerId').equals(sale.customerId).filter((e) => e.saleId === saleId).first()
      if (entry) {
        await db.utang.delete(entry.id)
        const c = await db.customers.get(sale.customerId)
        if (c) await db.customers.update(c.id, { balance: c.balance - entry.amount, updatedAt: t })
      }
    }
  })
}

/* ---------------- Utang (credit) ---------------- */

export async function addCustomer(name: string, phone = ''): Promise<Customer> {
  const t = now()
  const c: Customer = { id: uid(), name: name.trim(), phone, balance: 0, createdAt: t, updatedAt: t }
  await db.customers.add(c)
  return c
}

export async function updateCustomer(id: string, patch: Pick<Customer, 'name' | 'phone'>) {
  await db.customers.update(id, { name: patch.name.trim(), phone: patch.phone.trim(), updatedAt: now() })
}

/** Soft delete: hides the customer but keeps their history and balance. */
export async function archiveCustomer(id: string, archived = true) {
  await db.customers.update(id, { archived, updatedAt: now() })
}

async function chargeUtang(customerId: string, amount: Centavos, saleId?: string, note?: string) {
  const c = await db.customers.get(customerId)
  if (!c) return ''
  const t = now()
  const id = uid()
  await db.utang.add({ id, customerId, type: 'charge', amount, saleId, note, createdAt: t, updatedAt: t })
  await db.customers.update(customerId, { balance: c.balance + amount, updatedAt: t })
  return id
}

/** Add an utang entry without a sale (e.g. borrowed cash, or an old listahan balance). */
export async function addManualUtang(customerId: string, amount: Centavos, note: string): Promise<string> {
  return db.transaction('rw', db.customers, db.utang, () => chargeUtang(customerId, amount, undefined, note))
}

export async function recordPayment(customerId: string, amount: Centavos): Promise<string> {
  return db.transaction('rw', db.customers, db.utang, async () => {
    const c = await db.customers.get(customerId)
    if (!c) return ''
    const t = now()
    const id = uid()
    await db.utang.add({ id, customerId, type: 'payment', amount, createdAt: t, updatedAt: t })
    await db.customers.update(customerId, { balance: c.balance - amount, updatedAt: t })
    return id
  })
}

/** Remove an utang entry (used for Undo). */
export async function deleteUtangEntry(entryId: string) {
  await db.transaction('rw', db.customers, db.utang, async () => {
    const e = await db.utang.get(entryId)
    if (!e) return
    const c = await db.customers.get(e.customerId)
    if (c) {
      const delta = e.type === 'charge' ? -e.amount : e.amount
      await db.customers.update(c.id, { balance: c.balance + delta, updatedAt: now() })
    }
    await db.utang.delete(entryId)
  })
}

/* ---------------- Expenses ---------------- */

export async function addExpense(type: Expense['type'], amount: Centavos, note: string) {
  const t = now()
  const e: Expense = { id: uid(), type, amount, note, createdAt: t, updatedAt: t }
  await db.expenses.add(e)
  return e
}

/* ---------------- Cash drawer ---------------- */

/** Set the opening cash for a day ('YYYY-MM-DD'). Returns the previous amount (undefined if none), for Undo. */
export async function setOpeningCash(date: string, amount: Centavos | undefined): Promise<Centavos | undefined> {
  return db.transaction('rw', db.cashDays, async () => {
    const existing = await db.cashDays.where('date').equals(date).first()
    const t = now()
    if (amount === undefined) {
      if (existing) await db.cashDays.delete(existing.id)
    } else if (existing) {
      await db.cashDays.update(existing.id, { openingCash: amount, updatedAt: t })
    } else {
      await db.cashDays.add({ id: uid(), date, openingCash: amount, createdAt: t, updatedAt: t })
    }
    return existing?.openingCash
  })
}

/* ---------------- Backup ---------------- */

const BACKUP_KEY = 'lastBackupAt'

export const lastBackupAt = () => Number(localStorage.getItem(BACKUP_KEY) || 0)

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const stamp = () => new Date().toISOString().slice(0, 10)

export async function exportBackup() {
  const data: Record<string, unknown[]> = {}
  for (const name of ALL_TABLES) data[name] = await db.table(name).toArray()
  download(`tindahan-backup-${stamp()}.json`, JSON.stringify({ app: 'tindahan-pos', version: 1, exportedAt: now(), data }), 'application/json')
  localStorage.setItem(BACKUP_KEY, String(now()))
}

/** Replaces ALL data with the backup file's contents. */
export async function importBackup(file: File) {
  const json = JSON.parse(await file.text())
  if (json?.app !== 'tindahan-pos' || !json.data) throw new Error('Not a Tindahan backup file')
  await db.transaction('rw', ALL_TABLES.map((n) => db.table(n)), async () => {
    for (const name of ALL_TABLES) {
      await db.table(name).clear()
      if (Array.isArray(json.data[name])) await db.table(name).bulkAdd(json.data[name])
    }
  })
}

// Byte-order mark: tells Excel the file is UTF-8, so accented letters and the peso sign show correctly.
const BOM = '\uFEFF'

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

export async function exportSalesCsv() {
  const sales = await db.sales.orderBy('createdAt').toArray()
  const rows = [['Date', 'Item', 'Unit', 'Qty', 'Price', 'Line total', 'Payment', 'Voided']]
  for (const s of sales) {
    for (const i of s.items) {
      rows.push([new Date(s.createdAt).toLocaleString(), i.name, i.unitName, String(i.qty), String(i.price / 100), String((i.price * i.qty) / 100), s.payment, s.voided ? 'yes' : ''])
    }
  }
  download(`tindahan-sales-${stamp()}.csv`, BOM + rows.map((r) => r.map(csvCell).join(',')).join('\n'), 'text/csv')
}

/** Plain numbers (no peso sign), so spreadsheets can add them up. */
const pesoCell = (c: number) => String(c / 100)

/** ="4800016052132" keeps every digit as text in Excel and Sheets (a bare number shows as 4.8E+12). */
const barcodeCell = (u: ProductUnit) => (u.barcodes?.length ? `="${u.barcodes.join(' ')}"` : '')

/** One row per product, every number in its own column. Bigger units get "Unit 2 / Unit 2 size / Unit 2 price" columns. */
export function productsCsv(products: Product[]) {
  const sorted = [...products].sort((x, y) => x.name.localeCompare(y.name))
  const extra = Math.max(0, ...sorted.map((p) => p.units.length - 1))
  const header = ['Name', 'Category', 'Stock', 'Unit', 'Price', 'Cost', 'Barcode']
  for (let i = 2; i <= extra + 1; i++) header.push(`Unit ${i}`, `Unit ${i} size`, `Unit ${i} price`, `Unit ${i} barcode`)
  header.push('Expiry')
  const rows = [header]
  for (const p of sorted) {
    const row = [p.name, p.category, String(p.stock), p.baseUnit, pesoCell(p.units[0].price), p.cost ? pesoCell(p.cost) : '', barcodeCell(p.units[0])]
    for (let i = 1; i <= extra; i++) {
      const u = p.units[i]
      row.push(u?.name ?? '', u ? String(u.factor) : '', u ? pesoCell(u.price) : '', u ? barcodeCell(u) : '')
    }
    row.push(p.expiry ?? '')
    rows.push(row)
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n')
}

export async function exportProductsCsv() {
  const products = await db.products.filter((p) => !p.archived).toArray()
  download(`tindahan-products-${stamp()}.csv`, BOM + productsCsv(products), 'text/csv')
}
