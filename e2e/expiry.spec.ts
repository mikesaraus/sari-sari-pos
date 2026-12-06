import { test, expect, addProduct, dayFromToday, setSettings, tapPad } from './helpers'

test('Home warns about products expiring within 7 days and opens the list, soonest first', async ({ page }) => {
  await setSettings(page, { mode: 'advanced' })
  await addProduct(page, { name: 'Milk', price: '30', stock: '5', expiry: dayFromToday(3) })
  await addProduct(page, { name: 'Canned tuna', price: '35', stock: '5', expiry: dayFromToday(60) })
  await addProduct(page, { name: 'Bread', price: '5', stock: '2', expiry: dayFromToday(-1) })
  await addProduct(page, { name: 'Yogurt', price: '20', stock: '0', expiry: dayFromToday(2) }) // sold out: no warning

  await page.goto('#/')
  await page.getByRole('link', { name: /2 products expire within 7 days/ }).click()
  await expect(page).toHaveURL(/exp=1/)
  await expect(page.getByRole('button', { name: /Expiring \(2\)/ })).toBeVisible()
  const rows = page.locator('ul li')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toContainText('Bread')
  await expect(rows.nth(0)).toContainText('Expired')
  await expect(rows.nth(1)).toContainText('Milk')
  await expect(rows.nth(1)).toContainText('Expires in 3 days')
})

test('adding stock keeps the soonest date, or takes the new date if the shelf was empty', async ({ page }) => {
  await setSettings(page, { mode: 'advanced' })
  await addProduct(page, { name: 'Cheese', price: '40', stock: '5', expiry: dayFromToday(5) })
  await addProduct(page, { name: 'Eggs', price: '9', stock: '0', expiry: dayFromToday(-3) })

  for (const [name, expected] of [['Cheese', dayFromToday(5)], ['Eggs', dayFromToday(20)]]) {
    await page.goto('#/products')
    await page.getByRole('link', { name: new RegExp(name) }).click()
    await page.getByRole('button', { name: /Add stock/ }).click()
    const dialog = page.getByRole('dialog')
    await tapPad(page, '6')
    await dialog.getByLabel(/Expiry date of this stock/).fill(dayFromToday(20))
    await dialog.getByRole('button', { name: /Save/ }).click()
    await expect(page.getByLabel(/Expiry date \(soonest/)).toHaveValue(expected)
  }
})

test('Simple mode hides the date field but still shows the Home warning', async ({ page }) => {
  await setSettings(page, { mode: 'advanced' })
  await addProduct(page, { name: 'Milk', price: '30', stock: '5', expiry: dayFromToday(1) })
  await setSettings(page, { mode: 'simple' })

  await page.goto('#/')
  await expect(page.getByRole('link', { name: /1 product expires within 7 days/ })).toBeVisible()
  await page.goto('#/products')
  await page.getByRole('link', { name: /Milk/ }).click()
  await expect(page.getByText('Expires tomorrow')).toBeVisible()
  await expect(page.getByLabel(/Expiry date/)).toHaveCount(0)
})
