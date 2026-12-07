/**
 * Simple drawn pictures for starter products: one per kind of item, no brand logos or artwork.
 * Stored on the product as a small SVG data URL (like a photo), so the owner can replace it with a real photo.
 */

const svg = (bg: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="16" fill="${bg}"/>${body}</svg>`)}`

const can = (band: string, emblem = '') =>
  `<ellipse cx="48" cy="72" rx="24" ry="7" fill="#94a3b8"/><rect x="24" y="28" width="48" height="44" fill="#cbd5e1"/><rect x="24" y="38" width="48" height="24" fill="${band}"/>${emblem}<ellipse cx="48" cy="28" rx="24" ry="7" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>`

const fish = '<path d="M34 50 q10-9 22 0 q-12 9-22 0z M56 50 l8-6 v12z" fill="#fff"/>'
const drop = '<path d="M48 41 q7 9 0 16 q-7-7 0-16z" fill="#fff"/>'

const sachet = (fill: string, inner: string) =>
  `<path d="M26 18 h44 l-3 4 3 4 v44 l-3 4 3 4 h-44 l3-4 -3-4 v-44 l3-4z" fill="${fill}"/>${inner}`

const cup = '<path d="M36 44 h22 v14 a11 9 0 0 1 -22 0z" fill="#fff"/><path d="M58 48 h4 a4 4 0 0 1 0 8 h-4" stroke="#fff" stroke-width="3" fill="none"/>'
const bubbles = '<circle cx="40" cy="48" r="6" fill="#fff"/><circle cx="54" cy="44" r="4" fill="#fff"/><circle cx="52" cy="58" r="5" fill="#fff"/>'
const star = '<path d="M48 38 l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1z" fill="#fff"/>'

const bottle = (glass: string, label: string, cap: string) =>
  `<rect x="42" y="12" width="12" height="8" rx="2" fill="${cap}"/><path d="M43 20 h10 v10 q10 6 10 16 v32 a4 4 0 0 1 -4 4 h-22 a4 4 0 0 1 -4-4 v-32 q0-10 10-16z" fill="${glass}"/><rect x="33" y="50" width="30" height="16" fill="${label}"/>`

export const ICONS = {
  sardines: svg('#fee2e2', can('#dc2626', fish)),
  tuna: svg('#fef9c3', can('#ca8a04', fish)),
  meat: svg('#ffedd5', can('#9a3412', star)),
  milk: svg('#dbeafe', can('#2563eb', drop)),
  powderMilk: svg('#dbeafe', sachet('#2563eb', drop.replace('41', '38').replace('16z', '22z'))),
  coffee: svg('#f5e8dc', sachet('#78350f', cup)),
  drinkMix: svg('#ffedd5', sachet('#ea580c', cup)),
  noodles: svg('#fef3c7',
    '<path d="M20 46 h56 a28 22 0 0 1 -56 0z" fill="#f59e0b"/><path d="M28 44 q5-8 10 0 t10 0 10 0 10 0" stroke="#fde68a" stroke-width="4" fill="none"/><path d="M60 16 l-6 28 M68 18 l-8 26" stroke="#78350f" stroke-width="3"/>'),
  cupNoodles: svg('#fee2e2',
    '<path d="M24 28 h48 l-6 46 h-36z" fill="#fff" stroke="#dc2626" stroke-width="3"/><rect x="22" y="22" width="52" height="8" rx="3" fill="#dc2626"/><path d="M34 46 q4-6 7 0 t7 0 7 0 7 0" stroke="#f59e0b" stroke-width="4" fill="none"/>'),
  bread: svg('#fef3c7',
    '<path d="M18 50 a16 16 0 0 1 16-22 h28 a16 16 0 0 1 16 22 v20 h-60z" fill="#d97706"/><path d="M36 38 l6 8 M48 36 l6 8 M60 38 l5 7" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>'),
  water: svg('#e0f2fe', bottle('#7dd3fc', '#0284c7', '#0369a1')),
  softdrink: svg('#fee2e2', bottle('#7f1d1d', '#dc2626', '#991b1b')),
  tea: svg('#dcfce7', bottle('#bbf7d0', '#16a34a', '#15803d')),
  energy: svg('#fef9c3', bottle('#facc15', '#a16207', '#854d0e')),
  juiceBox: svg('#ffedd5',
    '<rect x="30" y="28" width="36" height="48" rx="3" fill="#f97316"/><path d="M30 28 l8-8 h28 l-8 8z" fill="#fdba74"/><path d="M56 22 l6-12" stroke="#fff" stroke-width="3"/><circle cx="48" cy="54" r="9" fill="#fde047"/>'),
  chips: svg('#fef9c3',
    '<path d="M24 20 q24 8 48 0 l-4 56 q-20 6-40 0z" fill="#eab308"/><ellipse cx="48" cy="48" rx="12" ry="9" fill="#fef08a"/>'),
  biscuit: svg('#fef3c7',
    '<rect x="22" y="22" width="52" height="52" rx="6" fill="#f59e0b"/><g fill="#92400e"><circle cx="36" cy="36" r="2.5"/><circle cx="48" cy="36" r="2.5"/><circle cx="60" cy="36" r="2.5"/><circle cx="36" cy="48" r="2.5"/><circle cx="48" cy="48" r="2.5"/><circle cx="60" cy="48" r="2.5"/><circle cx="36" cy="60" r="2.5"/><circle cx="48" cy="60" r="2.5"/><circle cx="60" cy="60" r="2.5"/></g>'),
  candy: svg('#fce7f3',
    '<path d="M28 48 l-12-10 v20z M68 48 l12-10 v20z" fill="#db2777"/><ellipse cx="48" cy="48" rx="20" ry="13" fill="#ec4899"/><path d="M40 38 q8 10 0 20 M52 38 q8 10 0 20" stroke="#fbcfe8" stroke-width="3" fill="none"/>'),
  seasoning: svg('#dcfce7', sachet('#16a34a', '<circle cx="48" cy="48" r="11" fill="#fff"/><circle cx="48" cy="48" r="5" fill="#16a34a"/>')),
  sauce: svg('#f1f5f9', bottle('#292524', '#f8fafc', '#dc2626')),
  vinegar: svg('#f1f5f9', bottle('#e2e8f0', '#16a34a', '#15803d')),
  ketchup: svg('#fee2e2', sachet('#dc2626', '<path d="M40 40 h16 l-3 22 h-10z" fill="#fff"/>')),
  oil: svg('#fef9c3', bottle('#fde047', '#ca8a04', '#a16207')),
  salt: svg('#f1f5f9',
    '<rect x="28" y="30" width="40" height="46" rx="6" fill="#fff" stroke="#94a3b8" stroke-width="3"/><path d="M32 30 q16-16 32 0z" fill="#94a3b8"/><g fill="#94a3b8"><circle cx="42" cy="22" r="2"/><circle cx="48" cy="18" r="2"/><circle cx="54" cy="22" r="2"/></g><rect x="28" y="46" width="40" height="14" fill="#2563eb"/>'),
  sack: svg('#f5f5f4',
    '<path d="M30 26 q18-8 36 0 l6 46 a6 6 0 0 1 -6 6 h-36 a6 6 0 0 1 -6-6z" fill="#e7e5e4" stroke="#a8a29e" stroke-width="3"/><path d="M34 26 q14 6 28 0" stroke="#a8a29e" stroke-width="3" fill="none"/><ellipse cx="48" cy="54" rx="10" ry="7" fill="#a8a29e"/>'),
  egg: svg('#fef3c7', '<ellipse cx="48" cy="52" rx="20" ry="25" fill="#fff" stroke="#d6d3d1" stroke-width="3"/><ellipse cx="42" cy="44" rx="5" ry="7" fill="#fafaf9"/>'),
  laundryBar: svg('#dbeafe', '<rect x="14" y="36" width="68" height="26" rx="6" fill="#2563eb"/><rect x="20" y="42" width="56" height="14" rx="4" fill="#60a5fa"/>' + bubbles.replace(/cy="(\d+)"/g, (_m, y) => `cy="${Number(y) - 22}"`)),
  detergent: svg('#dbeafe', sachet('#1d4ed8', bubbles)),
  fabcon: svg('#ede9fe', sachet('#7c3aed', '<path d="M48 60 q-14-10-10-18 a6 6 0 0 1 10 0 a6 6 0 0 1 10 0 q4 8-10 18z" fill="#fff"/>')),
  bleach: svg('#f1f5f9', bottle('#f8fafc', '#2563eb', '#2563eb')),
  dishwash: svg('#dcfce7', sachet('#22c55e', bubbles)),
  soap: svg('#fce7f3', '<ellipse cx="48" cy="56" rx="28" ry="16" fill="#f472b6"/><ellipse cx="48" cy="53" rx="20" ry="10" fill="#f9a8d4"/><circle cx="34" cy="28" r="7" fill="#fff" stroke="#f9a8d4" stroke-width="2"/><circle cx="52" cy="24" r="5" fill="#fff" stroke="#f9a8d4" stroke-width="2"/><circle cx="64" cy="32" r="4" fill="#fff" stroke="#f9a8d4" stroke-width="2"/>'),
  shampoo: svg('#ede9fe', sachet('#a855f7', drop.replace('41', '38').replace('16z', '22z'))),
  toothpaste: svg('#e0f2fe', '<path d="M18 40 h48 l12 4 v8 l-12 4 h-48z" fill="#fff" stroke="#0284c7" stroke-width="3"/><rect x="18" y="40" width="20" height="16" fill="#dc2626"/><rect x="78" y="44" width="6" height="8" fill="#0284c7"/>'),
  pad: svg('#fce7f3', '<rect x="30" y="18" width="36" height="60" rx="18" fill="#fff" stroke="#f472b6" stroke-width="3"/><rect x="38" y="30" width="20" height="36" rx="10" fill="#fbcfe8"/>'),
  alcohol: svg('#e0f2fe', bottle('#bae6fd', '#fff', '#16a34a').replace('fill="#fff"/>', 'fill="#fff"/><path d="M44 58 h8 M48 54 v8" stroke="#16a34a" stroke-width="3"/>')),
  candle: svg('#fef3c7', '<rect x="40" y="38" width="16" height="40" rx="2" fill="#fff" stroke="#d6d3d1" stroke-width="2"/><path d="M48 38 v-6" stroke="#44403c" stroke-width="2"/><path d="M48 14 q9 10 0 18 q-9-8 0-18z" fill="#f59e0b"/>'),
  matches: svg('#fee2e2', '<rect x="22" y="40" width="52" height="30" rx="3" fill="#dc2626"/><rect x="22" y="40" width="52" height="8" fill="#7f1d1d"/><path d="M36 40 v-18 M48 40 v-22 M60 40 v-16" stroke="#fde68a" stroke-width="3"/><circle cx="36" cy="22" r="3" fill="#b91c1c"/><circle cx="48" cy="18" r="3" fill="#b91c1c"/><circle cx="60" cy="24" r="3" fill="#b91c1c"/>'),
  lighter: svg('#e0f2fe', '<rect x="34" y="34" width="28" height="44" rx="5" fill="#0ea5e9"/><rect x="36" y="26" width="24" height="10" rx="2" fill="#94a3b8"/><path d="M48 8 q8 9 0 16 q-8-7 0-16z" fill="#f59e0b"/>'),
  coil: svg('#dcfce7', '<path d="M48 48 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -18 0 a16 16 0 1 1 30 0 a22 22 0 1 1 -42 0" stroke="#15803d" stroke-width="5" fill="none"/>'),
  tissue: svg('#f1f5f9', '<rect x="26" y="26" width="44" height="50" rx="4" fill="#fff" stroke="#cbd5e1" stroke-width="3"/><ellipse cx="48" cy="26" rx="22" ry="7" fill="#fff" stroke="#cbd5e1" stroke-width="3"/><ellipse cx="48" cy="26" rx="7" ry="3" fill="#cbd5e1"/>'),
  battery: svg('#fef9c3', '<rect x="22" y="34" width="48" height="28" rx="4" fill="#1f2937"/><rect x="22" y="34" width="16" height="28" rx="4" fill="#eab308"/><rect x="70" y="42" width="6" height="12" rx="1" fill="#1f2937"/><path d="M52 40 l-6 9 h6 l-4 8" stroke="#eab308" stroke-width="3" fill="none"/>'),
  diaper: svg('#e0f2fe', '<path d="M18 32 h60 v10 q-6 26-30 30 q-24-4-30-30z" fill="#fff" stroke="#38bdf8" stroke-width="3"/><rect x="18" y="32" width="60" height="8" fill="#38bdf8"/>'),
  pen: svg('#dbeafe', '<path d="M24 72 l6-14 34-34 8 8 -34 34z" fill="#2563eb"/><path d="M24 72 l6-14 8 8z" fill="#fde68a"/><path d="M58 30 l8 8" stroke="#1e3a8a" stroke-width="4"/>'),
  pencil: svg('#fef9c3', '<path d="M24 72 l6-14 34-34 8 8 -34 34z" fill="#eab308"/><path d="M24 72 l6-14 8 8z" fill="#fde68a"/><path d="M64 24 l8 8 4-4 -8-8z" fill="#f472b6"/>'),
  notebook: svg('#dcfce7', '<rect x="28" y="18" width="42" height="60" rx="3" fill="#16a34a"/><path d="M28 26 h-4 M28 36 h-4 M28 46 h-4 M28 56 h-4 M28 66 h-4" stroke="#14532d" stroke-width="3"/><rect x="38" y="30" width="24" height="10" rx="2" fill="#fff"/>'),
  paper: svg('#f1f5f9', '<path d="M30 16 h28 l12 12 v50 h-40z" fill="#fff" stroke="#94a3b8" stroke-width="3"/><path d="M38 40 h24 M38 50 h24 M38 60 h16" stroke="#cbd5e1" stroke-width="3"/>'),
} as const

export type IconKey = keyof typeof ICONS
