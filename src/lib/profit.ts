import type { Centavos, Sale, SaleItem } from './db'

/**
 * A cost of 0 means "cost not entered yet", not "free".
 * Profit only counts items with a known cost, so it is never overstated.
 */
export const hasCost = (i: SaleItem) => i.cost > 0

export const itemsProfit = (items: SaleItem[]): Centavos =>
  items.reduce((s, i) => (hasCost(i) ? s + (i.price - i.cost) * i.qty : s), 0)

export interface ProfitSummary {
  profit: Centavos // from items with a known cost
  noCostSales: Centavos // sales total of items with no cost (profit unknown)
  known: boolean // at least one item had a cost
}

export function profitSummary(sales: Sale[]): ProfitSummary {
  let profit = 0
  let noCostSales = 0
  let known = false
  for (const s of sales) {
    for (const i of s.items) {
      if (hasCost(i)) {
        profit += (i.price - i.cost) * i.qty
        known = true
      } else {
        noCostSales += i.price * i.qty
      }
    }
  }
  return { profit, noCostSales, known }
}
