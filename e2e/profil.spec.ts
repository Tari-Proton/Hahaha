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

async function ouvrirProfil(page: Page) {
  await page.goto('/Hahaha/')
  await page.getByRole('button', { name: 'Profil' }).click()
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
}

test.describe('écran Profil (lot 3)', () => {
  test('état vide drôle quand aucune session et aucune édition', async ({ page }) => {
    const externes = await bloqueReseauExterne(page)
    await ouvrirProfil(page)
    await expect(page.getByText(/première blague/i)).toBeVisible()
    await expect(page.getByText('Mis à jour après chaque session notée.')).toHaveCount(0)
    expect(externes).toEqual([])
  })

  test('édition manuelle (ton, thème, style, absurdité), badges « manuel », persistance après rechargement', async ({
    page,
  }) => {
    const externes = await bloqueReseauExterne(page)
    await ouvrirProfil(page)

    await page.locator('#champ-tone').fill('adore : absurde, blagues courtes')
    await page.locator('#champ-theme').fill('espace')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).first().click()
    await page.locator('#champ-style').fill('fausses news')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).last().click()
    const slider = page.locator('#champ-absurdite')
    await slider.focus()
    for (let i = 0; i < 4; i++) await slider.press('ArrowRight')

    await expect(slider).toHaveValue('9')
    await expect(page.getByText('9/10', { exact: true })).toBeVisible()
    await expect(page.getByText('Thèmes : espace')).toBeVisible()
    await expect(page.getByText('Styles qui font rire : fausses news')).toBeVisible()
    await expect(page.getByText('Mis à jour après chaque session notée.')).toBeVisible()
    expect(await page.getByText('manuel').count()).toBe(4)

    const profile = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('hahaha.profile.v1') ?? 'null'),
    )
    expect(profile.tone).toBe('adore : absurde, blagues courtes')
    expect(profile.themes).toEqual(['espace'])
    expect(profile.styles).toEqual(['fausses news'])
    expect(profile.absurdity).toBe(9)
    expect(profile.manualOverrides.sort()).toEqual(['absurdity', 'styles', 'themes', 'tone'])

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
    await expect(page.locator('#champ-tone')).toHaveValue('adore : absurde, blagues courtes')
    await expect(page.locator('#champ-absurdite')).toHaveValue('9')
    await expect(page.getByText('Thèmes : espace')).toBeVisible()
    await expect(page.getByText('Styles qui font rire : fausses news')).toBeVisible()
    expect(await page.getByText('manuel').count()).toBe(4)

    await page.getByRole('button', { name: 'Retirer le thème espace' }).click()
    await expect(page.getByText('Thèmes : espace')).toHaveCount(0)

    expect(externes).toEqual([])
  })

  test('réinitialisation avec confirmation inline, sans window.confirm', async ({ page }) => {
    const externes = await bloqueReseauExterne(page)
    await ouvrirProfil(page)

    await page.locator('#champ-tone').fill('mon ton perso')
    expect(await page.getByText('manuel').count()).toBe(1)

    page.on('dialog', (d) => d.dismiss())
    await page.getByRole('button', { name: 'Réinitialiser' }).click()
    await expect(
      page.getByText('Tout remettre à zéro et recalculer depuis tes sessions notées ?'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Annuler' }).click()
    await expect(page.locator('#champ-tone')).toHaveValue('mon ton perso')

    await page.getByRole('button', { name: 'Réinitialiser' }).click()
    await page.getByRole('button', { name: 'Confirmer la réinitialisation' }).click()
    await expect(page.locator('#champ-tone')).toHaveValue('')
    await expect(page.getByText('manuel')).toHaveCount(0)
    const profile = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('hahaha.profile.v1') ?? 'null'),
    )
    expect(profile.manualOverrides).toEqual([])

    expect(externes).toEqual([])
  })
})
