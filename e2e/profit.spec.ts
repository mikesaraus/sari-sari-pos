import { test, expect, addProduct, homeSummary, sellCash } from './helpers'

test('cost field is shown in Simple mode (product form and Add stock)', async ({ page }) => {
  await page.goto('#/products/new')
  await expect(page.getByLabel('Your cost per piece (optional)')).toBeVisible()
  await addProduct(page, { name: 'Soap', price: '30' })
  await page.goto('#/products')
  await page.getByRole('link', { name: /Soap/ }).click()
  await page.getByRole('button', { name: /Add stock/ }).click()
  await expect(page.getByLabel(/Price you paid per/)).toBeVisible()
})

test('profit is "—" when no item sold has a cost', async ({ page }) => {
  await addProduct(page, { name: 'Noodles', price: '20' })
  await sellCash(page, 'Noodles')
  const home = await homeSummary(page)
  await expect(home).toContainText('—')
  await expect(home).toContainText('Add your cost to products to see profit')
})

test('profit only counts items with a cost, and says how much has no cost', async ({ page }) => {
  await addProduct(page, { name: 'Noodles', price: '20' })
  await addProduct(page, { name: 'Soap', price: '30', cost: '22' })
  await sellCash(page, 'Noodles')
  await sellCash(page, 'Soap')

  const home = await homeSummary(page)
  await expect(home.getByText('Profit today').locator('..')).toContainText('₱8')
  await expect(home).toContainText('₱20 of sales have no cost yet')

  await page.goto('#/report')
  await expect(page.getByText('Profit', { exact: true }).locator('..')).toContainText('₱8')
  await expect(page.getByText(/₱20 of sales have no cost yet/)).toBeVisible()
})
