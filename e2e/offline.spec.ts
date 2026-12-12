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

test.describe('offline shell (réseau coupé)', () => {
  test('app servie par le service worker, navigation entre écrans et session démo complète hors ligne, zéro requête réseau', async ({
    page,
    context,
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
    await page.waitForFunction(async () => {
      const keys = await caches.keys()
      const name = keys.find((k) => k.startsWith('hahaha-shell'))
      if (!name) return false
      const cache = await caches.open(name)
      const reqs = await cache.keys()
      return reqs.some((r) => r.url.includes('/assets/'))
    })

    await context.setOffline(true)

    const horsServiceWorker: string[] = []
    const requetesEchouees: string[] = []
    page.on('response', (res) => {
      const url = res.url()
      if (!url.startsWith('http://') && !url.startsWith('https://')) return
      if (!res.fromServiceWorker()) horsServiceWorker.push(url)
    })
    page.on('requestfailed', (req) => {
      requetesEchouees.push(req.url())
    })

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)

    await page.getByRole('button', { name: 'Historique' }).click()
    await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible()
    await page.getByRole('button', { name: 'Profil' }).click()
    await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
    await page.getByRole('button', { name: 'Paramètres' }).click()
    await expect(page.getByRole('heading', { name: 'Paramètres' })).toBeVisible()
    await page.getByRole('button', { name: 'Accueil' }).click()
    await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()

    await page.getByRole('button', { name: 'LANCER' }).click()
    await expect(page).toHaveURL(/#\/session$/)
    await expect(page.getByRole('heading', { name: 'Session' })).toBeVisible()
    await expect(page.getByLabel('Temps restant')).toBeVisible()

    await page.getByRole('button', { name: 'Continue cette veine' }).click()
    await page.getByRole('button', { name: 'Change de veine' }).click()
    await page.getByRole('button', { name: 'Répondre en quelques mots' }).click()
    await page.getByLabel('Ta réponse en quelques mots').fill('encore !')
    await page.getByRole('button', { name: 'Envoyer' }).click()

    await expect(page.getByRole('heading', { name: 'Alors ?' })).toBeVisible({ timeout: 20_000 })
    await page.getByRole('button', { name: 'Note 9 sur 10' }).click()
    await page.getByRole('button', { name: 'Valider ma note' }).click()
    await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()
    await expect(page.getByText('Dernière note : 9/10')).toBeVisible()

    const sessions = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('hahaha.sessions.v1') ?? '[]'),
    )
    expect(sessions).toHaveLength(1)
    expect(sessions[0].bits.length).toBeGreaterThan(0)

    expect(requetesEchouees).toEqual([])
    expect(horsServiceWorker).toEqual([])
    expect(externes).toEqual([])
  })
})
