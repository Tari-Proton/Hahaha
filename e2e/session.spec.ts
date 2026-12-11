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

test.describe('session démo FULL', () => {
  test('session complète de bout en bout, zéro appel réseau externe, aucun lien cliquable', async ({
    page,
  }) => {
    const externes = await bloqueReseauExterne(page)

    await page.goto('/Hahaha/')
    await page.getByRole('button', { name: 'LANCER' }).click()
    await expect(page).toHaveURL(/#\/session$/)

    await expect(page.getByLabel('Temps restant')).toHaveText(/^[0-9]:[0-5][0-9]$/)
    await expect(page.getByText(/plongeurs|escargot|grille-pain|réfrigérateur|vélo|Lune|ombre|cafetière|ascenseur|puces|ordinateur/i)).toBeVisible()

    await expect(page.locator('main a[href^="http"], main a[href^="//"], main a[target="_blank"]')).toHaveCount(0)

    await page.getByRole('button', { name: 'Continue cette veine' }).click()
    await page.getByRole('button', { name: 'Change de veine' }).click()
    await page.getByRole('button', { name: 'Répondre en quelques mots' }).click()
    await page.getByLabel('Ta réponse en quelques mots').fill('encore une !')
    await page.getByRole('button', { name: 'Envoyer' }).click()

    await expect(page.getByRole('heading', { name: 'Alors ?' })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('main a[href^="http"], main a[href^="//"], main a[target="_blank"]')).toHaveCount(0)

    await page.getByRole('button', { name: 'Note 8 sur 10' }).click()
    await page.getByRole('button', { name: 'Valider ma note' }).click()

    await expect(page).toHaveURL(/#\/accueil$|^http:\/\/127\.0\.0\.1:\d+\/Hahaha\/#!?$/)
    await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()
    await expect(page.getByText('Dernière note : 8/10')).toBeVisible()
    await expect(page.getByText('🔥 1 jour d’affilée')).toBeVisible()
    await expect(page.getByText('Moyenne : 8/10')).toBeVisible()
    await expect(page.getByText(/Dernière session :/)).toBeVisible()

    await page.getByRole('button', { name: 'Historique' }).click()
    await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible()
    await expect(page.getByText('Moyenne générale : 8/10')).toBeVisible()
    await expect(page.getByText('1 session')).toBeVisible()
    await expect(page.getByText('Meilleure note : 8/10')).toBeVisible()
    await expect(page.getByText('8/10', { exact: true })).toBeVisible()
    await expect(page.getByText(/Veines jouées :/)).toBeVisible()

    const sessions = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('hahaha.sessions.v1') ?? '[]'),
    )
    expect(sessions).toHaveLength(1)
    expect(sessions[0].rating).toBe(8)
    expect(Array.isArray(sessions[0].bits)).toBe(true)
    expect(sessions[0].bits.length).toBeGreaterThan(0)
    expect(sessions[0].reactions).toEqual(['😂', '😐', '✍️ encore une !'])

    const profile = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('hahaha.profile.v1') ?? 'null'),
    )
    expect(profile).not.toBeNull()
    expect(profile.manualOverrides).toEqual([])

    expect(externes).toEqual([])
  })

  test('arrêt volontaire « j’arrête » mène à la notation puis à l’accueil', async ({ page }) => {
    const externes = await bloqueReseauExterne(page)

    await page.goto('/Hahaha/')
    await page.getByRole('button', { name: 'LANCER' }).click()
    await expect(page.getByRole('heading', { name: 'Session' })).toBeVisible()

    await page.getByRole('button', { name: 'j’arrête' }).click()
    await expect(page.getByRole('heading', { name: 'Alors ?' })).toBeVisible()

    await page.getByRole('button', { name: 'Note 5 sur 10' }).click()
    await page.getByRole('button', { name: 'Valider ma note' }).click()
    await expect(page.getByRole('heading', { name: 'Ma dose du jour' })).toBeVisible()
    await expect(page.getByText('Dernière note : 5/10')).toBeVisible()

    expect(externes).toEqual([])
  })
})
