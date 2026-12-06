import type { Product } from './db'

/** "26 piece (2 pack + 2)": shows stock in the largest unit too. */
export function stockLabel(p: Product) {
  const big = [...p.units].sort((a, b) => b.factor - a.factor)[0]
  const base = `${p.stock} ${p.baseUnit}`
  if (!big || big.factor <= 1 || p.stock < big.factor) return base
  const whole = Math.floor(p.stock / big.factor)
  const rest = p.stock % big.factor
  return `${base} (${whole} ${big.name}${rest ? ` + ${rest}` : ''})`
}
