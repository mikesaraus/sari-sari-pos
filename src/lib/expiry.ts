import type { Product } from './db'
import { startOfDay } from './money'

/** Warn this many days before a product expires. */
export const EXPIRY_WARN_DAYS = 7
const DAY = 86_400_000

const parse = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Whole days from today until a 'YYYY-MM-DD' date. 0 = today, negative = already expired. */
export const daysUntil = (date: string, today = startOfDay()) => Math.round((parse(date).getTime() - today) / DAY)

/** Expires within EXPIRY_WARN_DAYS (or already expired) and there is still some on the shelf. */
export const expiresSoon = (p: Product, today = startOfDay()) => !!p.expiry && p.stock > 0 && daysUntil(p.expiry, today) <= EXPIRY_WARN_DAYS

/** The soonest of two dates ('YYYY-MM-DD' compares correctly as text). */
export const soonest = (a?: string, b?: string) => (!a ? b : !b ? a : a < b ? a : b)

/** "Dec 5", or "Dec 5, 2027" when it is not this year. */
export const formatDate = (date: string) => {
  const d = parse(date)
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year })
}
