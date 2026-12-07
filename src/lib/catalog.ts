import type { Centavos } from './db'
import type { IconKey } from './catalogIcons'

/**
 * Starter catalog of common PH sari-sari products, added with stock 0 so setup takes minutes.
 *
 * Prices (centavos):
 * - `dti`: official SRP from the DTI "Basic Necessities and Prime Commodities" bulletin effective 11 May 2026
 *   (prices frozen until 31 Dec 2026). https://www.dti.gov.ph/dti-consumer-space/dti-latest-srps-basic-necessities-prime-commodities
 * - `typical`: not on the DTI list, so there is no official SRP. Typical sari-sari selling price from the
 *   PinoyNegosyo.net "2026 Sari-Sari Store Price List". Owners should check these against their own supplier.
 *
 * When the DTI list is updated, also update the date in en.ts `products.starterHint`.
 *
 * Product names only: the pictures are simple drawings (catalogIcons.ts), not brand artwork.
 */

export interface CatalogItem {
  name: string
  category: string
  icon: IconKey
  price: Centavos // per base unit
  unit: string // base unit
  pack?: { name: string; factor: number; price: Centavos }
  source: 'dti' | 'typical'
}

type Row = [name: string, icon: IconKey, price: Centavos, unit?: string, pack?: CatalogItem['pack']]

const group = (category: string, source: CatalogItem['source'], rows: Row[]): CatalogItem[] =>
  rows.map(([name, icon, price, unit = 'piece', pack]) => ({ name, category, icon, price, unit, pack, source }))

export const CATALOG: CatalogItem[] = [
  // ---------- DTI SRP (11 May 2026) ----------
  ...group('Canned', 'dti', [
    ['Saba Sardines 155g', 'sardines', 2150],
    ['Atami Sardines 155g', 'sardines', 2250],
    ['Mikado Sardines 155g', 'sardines', 2250],
    ['King Cup Sardines 155g', 'sardines', 1800],
    ['555 Sardines 155g', 'sardines', 2050],
    ['Lucky 7 Sardines 155g', 'sardines', 2050],
    ['Toyo Sardines Green 155g', 'sardines', 2000],
    ['Purefoods Luncheon Meat 165g', 'meat', 4000],
    ['CDO Luncheon Meat 165g', 'meat', 4100],
    ['Argentina Meat Loaf 150g', 'meat', 2375],
    ['CDO Meat Loaf 150g', 'meat', 2175],
    ['555 Meat Loaf 150g', 'meat', 1950],
    ['Argentina Corned Beef 150g', 'meat', 3675],
    ['Argentina Corned Beef 175g', 'meat', 4175],
    ['Star Corned Beef 150g', 'meat', 3400],
    ["Young's Town Corned Beef 150g", 'meat', 3425],
    ['Bingo Corned Beef 150g', 'meat', 2300],
    ['Purefoods Beef Loaf 150g', 'meat', 1815],
    ['Argentina Beef Loaf 150g', 'meat', 2200],
  ]),
  ...group('Milk', 'dti', [
    ['Jersey Condensed Creamer 390g', 'milk', 4450],
    ['Angel Evaporated Filled Milk 370mL', 'milk', 4800],
    ['Bear Brand Powdered Milk 135g', 'powderMilk', 5000],
    ['Birch Tree Full Cream Milk 150g', 'powderMilk', 7075],
  ]),
  ...group('Coffee', 'dti', [
    ['Café Puro 17g', 'coffee', 470, 'sachet'],
    ['Blend 45 3-in-1 18g', 'coffee', 550, 'sachet'],
    ['San Mig Coffee 3-in-1 Original 20g', 'coffee', 750, 'sachet'],
    ['Nescafé 3-in-1 Original 20g', 'coffee', 775, 'sachet'],
    ['Kopiko Black 3-in-1 30g', 'coffee', 850, 'sachet'],
    ['Great Taste Original Twin Pack 33g', 'coffee', 1000, 'sachet'],
  ]),
  ...group('Noodles', 'dti', [
    ['Payless Instant Mami 55g', 'noodles', 750],
    ['Quick Chow Instant Mami 55g', 'noodles', 775],
    ['Ho-Mi Instant Mami 55g', 'noodles', 900],
    ['Lucky Me! Instant Mami Chicken 55g', 'noodles', 900],
    ['Lucky Me! Instant Mami Beef 55g', 'noodles', 900],
  ]),
  ...group('Bread', 'dti', [
    ['Pinoy Pandesal (10 pcs) 250g', 'bread', 2725, 'pack'],
    ['Pinoy Tasty 450g', 'bread', 4400, 'loaf'],
  ]),
  ...group('Water', 'dti', [
    ['Wilkins Pure Water 500mL', 'water', 1100, 'bottle'],
    ['Wilkins Pure Water 1L', 'water', 1800, 'bottle'],
    ["Nature's Spring Water 500mL", 'water', 1050, 'bottle'],
    ["Nature's Spring Water 1L", 'water', 1650, 'bottle'],
    ['Absolute Distilled Water 500mL', 'water', 1675, 'bottle'],
  ]),
  ...group('Cooking', 'dti', [
    ['Lasap Iodized Salt 100g', 'salt', 475, 'pack'],
    ['Lasap Iodized Salt 250g', 'salt', 975, 'pack'],
    ['Lasap Rock Salt 250g', 'salt', 750, 'pack'],
  ]),
  ...group('Condiments', 'dti', [
    ['Datu Puti Vinegar 350mL', 'vinegar', 1925, 'bottle'],
    ['Silver Swan Vinegar 350mL', 'vinegar', 1925, 'bottle'],
    ['Silver Swan Vinegar Pouch 200mL', 'vinegar', 875, 'pack'],
    ['Datu Puti Soy Sauce 350mL', 'sauce', 2125, 'bottle'],
    ['Silver Swan Soy Sauce 350mL', 'sauce', 2225, 'bottle'],
    ['Silver Swan Soy Sauce Pouch 200mL', 'sauce', 1200, 'pack'],
    ['Datu Puti Patis 350mL', 'sauce', 2850, 'bottle'],
    ['Silver Swan Patis 350mL', 'sauce', 2600, 'bottle'],
    ['Lorins Patis Pouch 150mL', 'sauce', 1325, 'pack'],
  ]),
  ...group('Laundry', 'dti', [
    ['Surf Detergent Bar Blue 360g', 'laundryBar', 2325, 'bar'],
    ['Champion Detergent Bar 370g', 'laundryBar', 2500, 'bar'],
    ['Tide Detergent Bar 380g', 'laundryBar', 2400, 'bar'],
    ['Bonux Detergent Bar 380g', 'laundryBar', 2100, 'bar'],
    ['Speed Long Bar 370g', 'laundryBar', 2575, 'bar'],
  ]),
  ...group('Bath & body', 'dti', [
    ['Safeguard Pure White 55g', 'soap', 2200, 'bar'],
    ['Palmolive Naturals 55g', 'soap', 1700, 'bar'],
    ['Green Cross Pure Care Soap 55g', 'soap', 1500, 'bar'],
  ]),
  ...group('Household', 'dti', [
    // DTI price is per pack of 20; ₱2 per piece rounds up ₱1.95.
    ['Export Candle White #03', 'candle', 200, 'piece', { name: 'pack', factor: 20, price: 3900 }],
    ['Eveready Heavy Duty D Battery (2 pcs)', 'battery', 8175, 'pack'],
  ]),

  // ---------- Typical prices (no DTI SRP) ----------
  ...group('Drinks', 'typical', [
    ['Coca-Cola Mismo 295mL', 'softdrink', 2200, 'bottle'],
    ['Coca-Cola Sakto 200mL', 'softdrink', 1800, 'bottle'],
    ['Coca-Cola 1.5L', 'softdrink', 8500, 'bottle'],
    ['Sprite Mismo 295mL', 'softdrink', 2200, 'bottle'],
    ['Royal Tru-Orange Mismo 295mL', 'softdrink', 2200, 'bottle'],
    ['Pepsi Mismo 295mL', 'softdrink', 2200, 'bottle'],
    ['Mountain Dew Mismo 295mL', 'softdrink', 2200, 'bottle'],
    ['RC Cola 250mL', 'softdrink', 1700, 'bottle'],
    ['C2 Green Tea 500mL', 'tea', 3000, 'bottle'],
    ['Cobra Energy Drink 240mL', 'energy', 2400, 'bottle'],
    ['Sting Energy Drink 240mL', 'energy', 2800, 'bottle'],
    ['Zesto Juice 200mL', 'juiceBox', 1300, 'box'],
    ['Chuckie 250mL', 'juiceBox', 2400, 'box'],
    ['Yakult', 'juiceBox', 1200, 'bottle'],
  ]),
  ...group('Coffee', 'typical', [
    ['Kopiko Brown Twin Pack', 'coffee', 1700, 'sachet'],
    ['Kopiko Blanca Twin Pack', 'coffee', 1700, 'sachet'],
    ['Great Taste White Twin Pack', 'coffee', 1600, 'sachet'],
    ['Nescafé Classic Stick', 'coffee', 500, 'stick'],
    ['Coffee-Mate Sachet 5g', 'coffee', 300, 'sachet'],
    ['Milo Sachet 24g', 'drinkMix', 1500, 'sachet'],
    ['Bear Brand Sachet 33g', 'powderMilk', 2000, 'sachet'],
    ['Tang Juice Sachet 19g', 'drinkMix', 900, 'sachet'],
  ]),
  ...group('Noodles', 'typical', [
    ['Lucky Me! Pancit Canton Original 60g', 'noodles', 1800],
    ['Lucky Me! Pancit Canton Chilimansi 60g', 'noodles', 1800],
    ['Lucky Me! Pancit Canton Sweet & Spicy 60g', 'noodles', 1800],
    ['Lucky Me! La Paz Batchoy 55g', 'noodles', 1400],
    ['Nissin Cup Noodles Seafood 40g', 'cupNoodles', 2600, 'cup'],
  ]),
  ...group('Canned', 'typical', [
    ['Mega Sardines Green 155g', 'sardines', 2800],
    ['Ligo Sardines 155g', 'sardines', 2800],
    ['Century Tuna Flakes in Oil 155g', 'tuna', 4800],
    ['CDO Liver Spread 85g', 'meat', 2800],
  ]),
  ...group('Biscuits', 'typical', [
    ['SkyFlakes Crackers', 'biscuit', 1200, 'pack'],
    ['Fita Crackers', 'biscuit', 1200, 'pack'],
    ['Magic Flakes', 'biscuit', 1200, 'pack'],
    ['Hansel Sandwich', 'biscuit', 1300, 'pack'],
    ['Rebisco Sandwich', 'biscuit', 1200, 'pack'],
    ['Cream-O Sandwich', 'biscuit', 1200, 'pack'],
    ['M.Y. San Grahams', 'biscuit', 1300, 'pack'],
  ]),
  ...group('Snacks', 'typical', [
    ['Piattos 40g', 'chips', 2200, 'pack'],
    ['Nova 40g', 'chips', 2200, 'pack'],
    ['Chippy 27g', 'chips', 1200, 'pack'],
    ['Oishi Prawn Crackers', 'chips', 1200, 'pack'],
    ['Cheese Ring 60g', 'chips', 1500, 'pack'],
    ['Clover Chips 60g', 'chips', 2000, 'pack'],
  ]),
  ...group('Candy', 'typical', [
    ['Maxx Candy', 'candy', 100],
    ['White Rabbit', 'candy', 300],
    ['Choc-Nut', 'candy', 300],
    ['Cloud 9 Mini', 'candy', 1000],
    ['Stick-O Junior', 'candy', 1500, 'pack'],
    ['Mentos Roll', 'candy', 1800, 'roll'],
  ]),
  ...group('Cooking', 'typical', [
    ['Magic Sarap 8g', 'seasoning', 800, 'sachet'],
    ['Knorr Cube', 'seasoning', 900, 'cube'],
    ['Knorr Sinigang Mix 22g', 'seasoning', 1800, 'sachet'],
    ['Cooking Oil (tingi)', 'oil', 1600, 'pack'],
    ['Brown Sugar 1/4 kg', 'sack', 2500, 'pack'],
    ['White Sugar 1/4 kg', 'sack', 2800, 'pack'],
    ['Rice', 'sack', 6000, 'kilo'],
    ['Egg', 'egg', 1000, 'piece', { name: 'tray', factor: 30, price: 27000 }],
  ]),
  ...group('Condiments', 'typical', [
    ['UFC Banana Ketchup 200g', 'ketchup', 2600, 'pack'],
    ['Del Monte Tomato Sauce 200g', 'ketchup', 2400, 'pack'],
    ['Mang Tomas Sarsa (small)', 'sauce', 2500, 'bottle'],
  ]),
  ...group('Bath & body', 'typical', [
    ['Sunsilk Shampoo Sachet', 'shampoo', 1100, 'sachet'],
    ['Palmolive Shampoo Sachet', 'shampoo', 1100, 'sachet'],
    ['Creamsilk Conditioner Sachet', 'shampoo', 1200, 'sachet'],
    ['Colgate Toothpaste Sachet', 'toothpaste', 700, 'sachet'],
    ['Close-Up Toothpaste Sachet', 'toothpaste', 700, 'sachet'],
    ['Rexona Deodorant Sachet', 'shampoo', 1500, 'sachet'],
    ['Modess Napkin', 'pad', 1200],
    ['Ethyl Alcohol 40% 250mL', 'alcohol', 4200, 'bottle'],
  ]),
  ...group('Laundry', 'typical', [
    ['Surf Powder Sachet', 'detergent', 1700, 'sachet'],
    ['Ariel Powder Sachet', 'detergent', 1800, 'sachet'],
    ['Tide Powder Sachet', 'detergent', 1700, 'sachet'],
    ['Downy Sachet', 'fabcon', 1100, 'sachet'],
    ['Zonrox Bleach 250mL', 'bleach', 2400, 'bottle'],
    ['Joy Dishwashing Sachet', 'dishwash', 1600, 'sachet'],
  ]),
  ...group('Household', 'typical', [
    ['Matches', 'matches', 500, 'box'],
    ['Lighter', 'lighter', 2000],
    ['Katol Mosquito Coil', 'coil', 500, 'coil'],
    ['Tissue Roll', 'tissue', 2000, 'roll'],
    ['Eveready AA Battery (2 pcs)', 'battery', 4500, 'pack'],
  ]),
  ...group('Baby', 'typical', [
    ['EQ Diaper Medium', 'diaper', 1300],
    ['EQ Diaper Large', 'diaper', 1400],
  ]),
  ...group('School', 'typical', [
    ['Ballpen', 'pen', 800],
    ['Pencil', 'pencil', 1000],
    ['Notebook', 'notebook', 2500],
    ['Bond Paper (long)', 'paper', 300, 'sheet'],
  ]),
]
