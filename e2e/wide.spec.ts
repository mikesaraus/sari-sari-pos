import { test, expect, addProduct } from './helpers'

// Tablets (landscape) and computers: 1024px and wider.
test.use({ viewport: { width: 1280, height: 800 } })

test('on a wide screen the cart stays open beside the products', async ({ page }) => {
  await addProduct(page, { name: 'Candy', price: '8', stock: '50' })
  await page.goto('#/sell')
  const cart = page.getByRole('complementary', { name: 'Items' })
  await expect(cart).toContainText('No items yet')

  await page.getByRole('button', { name: /Candy/ }).first().click()
  await expect(cart).toContainText('Candy')
  await expect(page.getByRole('button', { name: /^🧺/ })).toBeHidden() // the phone cart bar is not used

  await cart.getByRole('button', { name: 'Type how many Candy' }).click()
  await page.getByRole('button', { name: '1', exact: true }).click()
  await page.getByRole('button', { name: '2', exact: true }).click()
  await page.getByRole('button', { name: /Done/ }).click()
  await expect(cart).toContainText('₱96')

  await cart.getByRole('button', { name: 'Pay ₱96' }).click()
  await page.getByRole('button', { name: 'Exact' }).click()
  await page.getByRole('button', { name: /Done/ }).click()
  await expect(page.getByText('Sale saved: ₱96')).toBeVisible()
  await expect(cart).toContainText('No items yet')
})

test('no page scrolls sideways on a wide screen', async ({ page }) => {
  await addProduct(page, { name: 'A product with a very long name that keeps going and going', price: '10', stock: '5' })
  for (const route of ['', 'sell', 'products', 'utang', 'report', 'settings']) {
    await page.goto(`#/${route}`)
    await expect(page.locator('h1').first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `#/${route}`).toBeLessThanOrEqual(0)
  }
})
