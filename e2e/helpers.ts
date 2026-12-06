import { test as base, expect, type Page } from '@playwright/test'

/** Every test fails if the app logs a console error. Each test gets a fresh, empty database. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(e.message))
    await use(errors)
    expect(errors, 'console errors').toEqual([])
  }, { auto: true }],
})
export { expect }

/** Tap digits on the app's on-screen number pad. */
export async function tapPad(page: Page, digits: string) {
  for (const d of digits) await page.getByRole('button', { name: d, exact: true }).click()
}

export async function addProduct(page: Page, p: { name: string; price: string; cost?: string; stock?: string }) {
  await page.goto('#/products') // come from the list like a user, so Save's "go back" lands there
  await page.getByRole('link', { name: /Add product/ }).click()
  await page.getByLabel('Product name').fill(p.name)
  await page.getByLabel(/Selling price/).fill(p.price)
  if (p.cost) await page.getByLabel(/Your cost/).fill(p.cost)
  if (p.stock) await page.getByLabel(/How many do you have now/).fill(p.stock)
  await page.getByRole('button', { name: /Save/ }).click()
  await expect(page.getByText(`Saved ${p.name}`)).toBeVisible()
}

/** Tap a product once per item in `times`, then pay exact cash. */
export async function sellCash(page: Page, name: string, times = 1) {
  await page.goto('#/sell')
  const tile = page.getByRole('button', { name: new RegExp(name) }).first()
  for (let i = 0; i < times; i++) await tile.click()
  await page.getByRole('button', { name: /^Pay/ }).click()
  await page.getByRole('button', { name: 'Exact' }).click()
  await page.getByRole('button', { name: /Done/ }).click()
  await expect(page.getByText(/Sale saved/)).toBeVisible()
}

export async function setPin(page: Page, pin: string) {
  await page.evaluate((p) => {
    const s = JSON.parse(localStorage.getItem('settings') || '{}')
    localStorage.setItem('settings', JSON.stringify({ ...s, pin: p }))
  }, pin)
  await page.reload()
}

/** The Home summary card (sales, profit, unpaid utang). */
export const homeSummary = async (page: Page) => {
  await page.goto('#/')
  return page.locator('section').first()
}
