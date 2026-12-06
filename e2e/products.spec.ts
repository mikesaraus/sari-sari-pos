import { test, expect, addProduct, tapPad } from './helpers'

test('edit an existing product; stock added while editing is kept on Save', async ({ page }) => {
  await addProduct(page, { name: 'Sardines', price: '22', cost: '18', stock: '5' })
  await page.goto('#/products')
  await page.getByRole('link', { name: /Sardines/ }).click()

  // The form starts with the saved values.
  await expect(page.getByLabel('Product name')).toHaveValue('Sardines')
  await expect(page.getByLabel(/Selling price/)).toHaveValue('22')
  await expect(page.getByLabel(/Your cost/)).toHaveValue('18')

  await page.getByLabel(/Selling price/).fill('24')
  await page.getByRole('button', { name: /Add stock/ }).click()
  await tapPad(page, '3')
  await page.getByRole('dialog').getByRole('button', { name: /Save/ }).click()
  await expect(page.getByText('In stock now').locator('..')).toContainText('8 piece')
  await expect(page.getByLabel(/Selling price/)).toHaveValue('24') // unsaved edit survives the restock

  await page.getByRole('button', { name: /Save/ }).click()
  await expect(page.getByText('Saved Sardines')).toBeVisible()
  const row = page.getByRole('link', { name: /Sardines/ })
  await expect(row).toContainText('8 piece')
  await expect(row).toContainText('₱24')
})

test('Other amount starts empty every time it opens', async ({ page }) => {
  await page.goto('#/sell')
  await page.getByRole('button', { name: /Other amount/ }).click()
  await page.getByPlaceholder(/What is it/).fill('Ice')
  await tapPad(page, '7')
  await page.getByRole('button', { name: /Close/ }).click()
  await page.getByRole('button', { name: /Other amount/ }).click()
  await expect(page.getByPlaceholder(/What is it/)).toHaveValue('')
  await expect(page.getByRole('button', { name: /Add/ })).toBeDisabled()
})

test('a new cost entered in Add stock is kept when the form is saved', async ({ page }) => {
  await addProduct(page, { name: 'Shampoo', price: '8', cost: '6', stock: '10' })
  await page.goto('#/products')
  await page.getByRole('link', { name: /Shampoo/ }).click()
  await page.getByRole('button', { name: /Add stock/ }).click()
  const dialog = page.getByRole('dialog')
  await tapPad(page, '12')
  await dialog.getByLabel(/Price you paid per/).fill('7')
  await dialog.getByRole('button', { name: /Save/ }).click()
  await expect(page.getByLabel(/Your cost/)).toHaveValue('7')

  await page.getByRole('button', { name: /Save/ }).click()
  await expect(page.getByText('Saved Shampoo')).toBeVisible()
  await page.getByRole('link', { name: /Shampoo/ }).click()
  await expect(page.getByLabel(/Your cost/)).toHaveValue('7')
})
