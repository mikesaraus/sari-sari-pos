/**
 * Barcodes (EAN-13/EAN-8) for starter catalog products, from Open Food Facts (https://openfoodfacts.org),
 * Open Database License. Matched by hand against the OFF products sold in the Philippines (export of
 * 2026-12-07): only kept when brand, product, flavor and size all agree and the check digit is valid.
 * The comment is OFF's own name for the product. Products not listed here get their barcode the first time
 * the store scans them ("New barcode" on Sell).
 */
export const CATALOG_BARCODES: Record<string, string> = {
  // Canned
  'Lucky 7 Sardines 155g': '0748485200101', // Lucky 7 Sardines in Tomato Sauce, 155g
  'CDO Luncheon Meat 165g': '4800249908985', // cdo luncheon meat 165g
  'Argentina Meat Loaf 150g': '0748485801490', // argentina meat loaf 150g
  'CDO Meat Loaf 150g': '4800249909333', // cdo meat loaf 150g
  'Argentina Corned Beef 150g': '0748485800431', // argentina corned beef 150g
  'Argentina Corned Beef 175g': '0748485800011', // Argentina Corned Beef, 175 g
  'Argentina Beef Loaf 150g': '0748485800738', // argentina beef loaf 150g
  'Ligo Sardines 155g': '4800163443043', // ligo sardines (g) 155g
  'Century Tuna Flakes in Oil 155g': '0748485100401', // century tuna (p) 155g / CENTURY TUNA F/O 155 g
  // Coffee and drink mixes
  'Nescafé 3-in-1 Original 20g': '4800361403764', // nescafe original 20g
  'Great Taste Original Twin Pack 33g': '4800016021169', // Great Taste Original 3-in-1 Coffee Mix, 33g
  'Kopiko Brown Twin Pack': '8998666001719', // kopiko twin (bwn) 40g brown
  'Kopiko Blanca Twin Pack': '8998666001726', // kopiko twin (w) 40g blanca
  'Great Taste White Twin Pack': '4800016022265', // great taste twin (w) white 40g
  'Nescafé Classic Stick': '4800361339568', // nescafe stick (r) classic 1.9g
  'Coffee-Mate Sachet 5g': '48025515', // coffee mate 5g
  'Milo Sachet 24g': '4800361413480', // milo 24g
  'Bear Brand Sachet 33g': '4800361410816', // bear brand (w) milk 33g
  // Noodles
  'Payless Instant Mami 55g': '4800016553332', // Payless Instant Mami Beef, 55 g (beef flavor)
  'Lucky Me! Instant Mami Chicken 55g': '4807770270024', // lm chicken 55g
  'Lucky Me! Pancit Canton Original 60g': '4807770271229', // Lucky Me Pancit Canton, 60 g
  'Lucky Me! La Paz Batchoy 55g': '4807770272813', // Lucky Me Batchoy (Instant Noodle Soup), 55 g
  // Bread
  'Pinoy Tasty 450g': '4809010180773', // SariMonde Pinoy Tasty, 450g
  // Water and drinks
  'Wilkins Pure Water 500mL': '4801981107971', // Wilkins Pure Purified Drinking Water, 500 ml
  'Wilkins Pure Water 1L': '4801981119981', // Wilkins Pure Purified Drinking Water, 1L
  "Nature's Spring Water 500mL": '4800049720114', // Natures Spring Purified Drinking Water, 500 mL
  "Nature's Spring Water 1L": '4800049720121', // Nature's Spring Pure water 1L
  'Absolute Distilled Water 500mL': '4800014144082', // Absolute P.distilled water, 500 ml
  'Coca-Cola 1.5L': '4801981116072', // Coca Cola original taste, 1.5l
  'RC Cola 250mL': '4806527711339', // RC Cola 250Ml
  // Condiments and cooking
  'Datu Puti Patis 350mL': '4801668505038', // Datu Puti Patis, 350ml
  'Magic Sarap 8g': '48025522', // Maggi magic sarap 8g
  'Knorr Sinigang Mix 22g': '4800888600790', // knorr sinigang original 22g
  'Del Monte Tomato Sauce 200g': '4800024574930', // Del Monte Tomato Sauce, 200g
  // Biscuits and snacks
  'SkyFlakes Crackers': '0750515018402', // M.Y. San sky flakes 25g
  'Fita Crackers': '0750515017429', // fita crackers (r) 30g
  'Nova 40g': '4800016663802', // nova (r) 38g cheddar
}
