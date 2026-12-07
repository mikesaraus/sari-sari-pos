import { readFile } from 'node:fs/promises'
import { test, expect, addProduct, setPin, tapPad } from './helpers'

test('a PIN that starts with 0 unlocks', async ({ page }) => {
  await setPin(page, '0123')
  await page.goto('#/settings')
  await expect(page.getByText('Enter the owner PIN')).toBeVisible()
  await tapPad(page, '0123')
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByRole('heading', { name: 'Backup' })).toBeVisible()
})

test('products CSV has one number per column', async ({ page }) => {
  await addProduct(page, { name: 'Café Puro 17g', price: '4.70', cost: '4', stock: '12' })
  await page.goto('#/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Products \(Excel\)/ }).click()])
  const text = await readFile((await download.path())!, 'utf8')
  expect(text.charCodeAt(0)).toBe(0xfeff) // BOM so Excel reads UTF-8
  const [header, row] = text.slice(1).split('\n')
  expect(header).toBe('"Name","Category","Stock","Unit","Price","Cost","Barcode","Expiry"')
  expect(row).toBe('"Café Puro 17g","","12","piece","4.7","4","",""')
})

test('the PIN pad does not move when the first digit is typed', async ({ page }) => {
  await setPin(page, '1234')
  await page.goto('#/settings')
  const one = page.getByRole('button', { name: '1', exact: true })
  const before = await one.boundingBox()
  await one.click()
  expect((await one.boundingBox())?.y).toBe(before?.y)
})

test('screen size makes everything smaller and is remembered', async ({ page }) => {
  const rootPx = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
  await page.goto('#/settings')
  expect(await rootPx()).toBe('20px') // Larger is the default
  await page.getByRole('button', { name: /Smaller/ }).click()
  expect(await rootPx()).toBe('16px')
  await expect(page.getByRole('button', { name: /Smaller/ })).toHaveAttribute('aria-pressed', 'true')
  const save = await page.getByRole('button', { name: /Save backup file/ }).boundingBox()
  expect(save!.height).toBeGreaterThanOrEqual(56) // tap targets stay at least 56px
  await page.reload()
  expect(await rootPx()).toBe('16px')
  await page.getByRole('button', { name: /Medium/ }).click()
  expect(await rootPx()).toBe('18px')
})
