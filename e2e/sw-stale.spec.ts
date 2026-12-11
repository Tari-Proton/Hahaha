import { test, expect, type Page } from '@playwright/test'

async function bloqueReseauExterne(page: Page): Promise<string[]> {
  const externes: string[] = []
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue()
    }
    externes.push(url)
    return route.abort()
  })
  return externes
}

test('sw : rechargement servi par le r\u00e9seau, cache v2 actif et v1 purg\u00e9, z\u00e9ro r\u00e9seau externe', async ({
  page,
}) => {
  const externes = await bloqueReseauExterne(page)

  await page.goto('/Hahaha/')
  await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()

  await page.waitForFunction(async () => {
    const regs = await navigator.serviceWorker.getRegistrations()
    return regs.length > 0
  })

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()

  await page.getByRole('button', { name: 'LANCER' }).click()
  await expect(page.getByRole('heading', { name: 'Session' })).toBeVisible()
  await expect(page.getByLabel('Temps restant')).toHaveText(/^[0-9]:[0-5][0-9]$/)

  await page.waitForFunction(async () => {
    await navigator.serviceWorker.ready
    const keys = await caches.keys()
    return keys.includes('hahaha-shell-v2') && !keys.includes('hahaha-shell-v1')
  })

  const keys = await page.evaluate(() => caches.keys())
  expect(keys).toContain('hahaha-shell-v2')
  expect(keys).not.toContain('hahaha-shell-v1')

  expect(externes).toEqual([])
})
