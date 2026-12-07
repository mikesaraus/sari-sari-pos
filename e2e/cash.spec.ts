import { test, expect, addProduct, sellCash, setSettings, tapPad } from './helpers'

const drawer = (page: import('@playwright/test').Page) => page.getByRole('heading', { name: 'Cash drawer' }).locator('..')

test('opening cash is added to the cash that should be in the drawer, with Undo', async ({ page }) => {
  await setSettings(page, { mode: 'advanced' })
  await addProduct(page, { name: 'Softdrink', price: '25', stock: '10' })
  await sellCash(page, 'Softdrink')

  await page.goto('#/report')
  await expect(drawer(page)).toContainText(/Cash from sales in drawer\s*₱25/)
  await drawer(page).getByRole('button', { name: /Opening cash/ }).click()
  await tapPad(page, '500')
  await page.getByRole('dialog').getByRole('button', { name: /Save/ }).click()
  await expect(drawer(page)).toContainText(/Opening cash\s*₱500/)
  await expect(drawer(page)).toContainText(/Cash that should be in the drawer\s*₱525/)

  await drawer(page).getByRole('button', { name: /Change/ }).click()
  await tapPad(page, '⌫⌫⌫300')
  await page.getByRole('dialog').getByRole('button', { name: /Save/ }).click()
  await expect(drawer(page)).toContainText(/Cash that should be in the drawer\s*₱325/)
  await page.getByRole('button', { name: /Undo/ }).click()
  await expect(drawer(page)).toContainText(/Cash that should be in the drawer\s*₱525/)

  // Opening cash belongs to one day: yesterday has none, and multi-day periods don't show it.
  await page.getByRole('button', { name: 'Yesterday' }).click()
  await expect(drawer(page).getByRole('button', { name: /Opening cash/ })).toBeVisible()
  await page.getByRole('button', { name: '7 days' }).click()
  await expect(drawer(page)).not.toContainText('Opening cash')
})

test('a backup made before opening cash and open orders existed still restores', async ({ page }, testInfo) => {
  await setSettings(page, { mode: 'advanced' })
  const t = Date.now()
  const oldBackup = {
    app: 'tindahan-pos', version: 1, exportedAt: t,
    data: {
      products: [{ id: 'p1', name: 'Old product', category: '', baseUnit: 'piece', units: [{ id: 'u1', name: 'piece', factor: 1, price: 1000 }], stock: 4, cost: 0, lowStock: 1, favorite: false, archived: false, createdAt: t, updatedAt: t }],
      sales: [], stockMoves: [], customers: [], utang: [], expenses: [],
    },
  }
  const file = testInfo.outputPath('old-backup.json')
  await (await import('node:fs/promises')).writeFile(file, JSON.stringify(oldBackup))

  page.on('dialog', (d) => d.accept()) // the "replace all records?" confirm
  await page.goto('#/settings')
  await page.locator('input[type=file][accept*="json"]').setInputFiles(file)
  await expect(page.getByText('Backup restored')).toBeVisible()
  await page.goto('#/products')
  await expect(page.getByRole('link', { name: /Old product/ })).toContainText('4 piece')
  await page.goto('#/report')
  await expect(drawer(page).getByRole('button', { name: /Opening cash/ })).toBeVisible()
  // it has no open orders table either (added later): selling still works
  await page.goto('#/sell')
  await page.getByRole('button', { name: /Old product/ }).click()
  await expect(page.getByRole('button', { name: 'Pay ₱10' })).toBeVisible()
})
