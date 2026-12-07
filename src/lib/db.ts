import Dexie, { type EntityTable } from 'dexie'

/** All money is stored as integer centavos to avoid rounding errors. */
export type Centavos = number

export interface ProductUnit {
  id: string
  name: string // e.g. "piece", "pack", "case"
  factor: number // how many base units are in this unit (base unit = 1)
  price: Centavos
  barcodes?: string[] // EAN/UPC codes printed on this unit (a pack has its own code), normalized by normalizeBarcode
}

export interface Product {
  id: string
  name: string
  category: string
  photo?: string // small JPEG data URL
  baseUnit: string // smallest unit stock is counted in, e.g. "piece"
  units: ProductUnit[] // units[0] is always the base unit (factor 1)
  stock: number // in base units
  cost: Centavos // cost per base unit (latest restock)
  lowStock: number // warn at or below this stock (base units)
  expiry?: string // 'YYYY-MM-DD', soonest expiry date of what is on the shelf (optional)
  favorite: boolean
  archived: boolean
  notStocked?: boolean // added from the starter list and never stocked yet (not counted as running low)
  createdAt: number
  updatedAt: number
}

export interface SaleItem {
  productId: string | null // null for "Other amount"
  name: string
  unitName: string
  factor: number
  qty: number
  price: Centavos // per unit sold
  cost: Centavos // per unit sold (cost per base × factor), for profit
}

/** A line in a cart: a sale item plus a key that is stable while the cart is edited. */
export type CartLine = SaleItem & { key: string }

/** A cart that has not been paid yet. Simple and Advanced use one; Expert keeps several open (e.g. dine-in tables). */
export interface OpenOrder {
  id: string
  label: string // "Order 1", or a name the owner typed ("Table 2", "Juan")
  items: CartLine[]
  createdAt: number
  updatedAt: number
}

export type PaymentMethod = 'cash' | 'gcash' | 'utang'

export interface Sale {
  id: string
  items: SaleItem[]
  total: Centavos
  profit: Centavos
  payment: PaymentMethod
  cashReceived?: Centavos
  customerId?: string
  voided: boolean
  createdAt: number
  updatedAt: number
}

export type StockMoveType = 'sale' | 'restock' | 'adjust' | 'void'

export interface StockMove {
  id: string
  productId: string
  type: StockMoveType
  qty: number // base units, negative = out
  unitCost?: Centavos // per base unit, for restocks
  note?: string
  refId?: string // sale id
  createdAt: number
  updatedAt: number
}

export interface Customer {
  id: string
  name: string
  phone: string
  balance: Centavos // positive = they owe the store
  archived?: boolean // removed from lists (history kept, can be restored)
  createdAt: number
  updatedAt: number
}

export interface UtangEntry {
  id: string
  customerId: string
  type: 'charge' | 'payment'
  amount: Centavos
  saleId?: string
  note?: string
  createdAt: number
  updatedAt: number
}

export interface Expense {
  id: string
  type: 'expense' | 'owner_take'
  amount: Centavos
  note: string
  createdAt: number
  updatedAt: number
}

/** One row per store day: the cash counted in the drawer before the first sale. */
export interface CashDay {
  id: string
  date: string // 'YYYY-MM-DD' (local)
  openingCash: Centavos
  createdAt: number
  updatedAt: number
}

export const db = new Dexie('tindahan-pos') as Dexie & {
  products: EntityTable<Product, 'id'>
  sales: EntityTable<Sale, 'id'>
  stockMoves: EntityTable<StockMove, 'id'>
  customers: EntityTable<Customer, 'id'>
  utang: EntityTable<UtangEntry, 'id'>
  expenses: EntityTable<Expense, 'id'>
  cashDays: EntityTable<CashDay, 'id'>
  openOrders: EntityTable<OpenOrder, 'id'>
}

// UUID ids + updatedAt on every row so cloud sync can be added later.
db.version(1).stores({
  products: 'id, name, category, archived, updatedAt',
  sales: 'id, createdAt, customerId, updatedAt',
  stockMoves: 'id, productId, createdAt, updatedAt',
  customers: 'id, name, updatedAt',
  utang: 'id, customerId, createdAt, updatedAt',
  expenses: 'id, createdAt, updatedAt',
})

// v2: opening cash per day.
db.version(2).stores({
  cashDays: 'id, date, updatedAt',
})

// v3: unpaid carts are saved, so they survive closing the app (several at once in Expert mode).
db.version(3).stores({
  openOrders: 'id, createdAt, updatedAt',
})

export const uid = () => crypto.randomUUID()
export const now = () => Date.now()

export const ALL_TABLES = ['products', 'sales', 'stockMoves', 'customers', 'utang', 'expenses', 'cashDays', 'openOrders'] as const
