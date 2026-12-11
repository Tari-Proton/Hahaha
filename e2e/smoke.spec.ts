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

test('smoke : chargement, navigation, persistance des paramètres, zéro réseau externe', async ({
  page,
}) => {
  const externes = await bloqueReseauExterne(page)

  await page.goto('/Hahaha/')
  await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'LANCER' })).toBeVisible()

  await page.getByRole('button', { name: 'LANCER' }).click()
  await expect(page).toHaveURL(/#\/session$/)
  await expect(page.getByRole('heading', { name: 'Session' })).toBeVisible()
  await expect(page.getByLabel('Temps restant')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue cette veine' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Change de veine' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Répondre en quelques mots' })).toBeVisible()

  await page.getByRole('button', { name: 'Historique' }).click()
  await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible()

  await page.getByRole('button', { name: 'Profil' }).click()
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await expect(page.getByRole('heading', { name: 'Paramètres' })).toBeVisible()

  const champModele = page.locator('#champ-modele')
  const champRelay = page.locator('#champ-relay')
  await champModele.fill('modele-demo-e2e')
  await champRelay.fill('https://relay-demo.invalid/v1/chat/completions')

  await page.reload()
  await page.getByRole('button', { name: 'Paramètres' }).click()
  await expect(page.locator('#champ-modele')).toHaveValue('modele-demo-e2e')
  await expect(page.locator('#champ-relay')).toHaveValue(
    'https://relay-demo.invalid/v1/chat/completions',
  )

  const manifest = await page.evaluate(async () => {
    const res = await fetch('manifest.webmanifest')
    return res.json()
  })
  expect(manifest.short_name).toBe('Hahaha')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2)

  await page.waitForFunction(async () => {
    const regs = await navigator.serviceWorker.getRegistrations()
    return regs.length > 0
  })

  expect(externes).toEqual([])
})
