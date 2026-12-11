import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { SettingsProvider } from './settings/SettingsContext'
import { SETTINGS_STORAGE_KEY } from './settings/settings'

function renderApp() {
  return render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
}

describe('navigation entre écrans', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    cleanup()
  })

  it('charge l\u2019accueil puis navigue vers chaque écran', async () => {
    renderApp()
    expect(screen.getByRole('heading', { name: 'Ma dose du jour' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'LANCER' }))
    expect(window.location.hash).toBe('#/session')
    expect(await screen.findByRole('heading', { name: 'Session' })).toBeTruthy()
    expect(screen.getByLabelText('Temps restant')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Historique' }))
    expect(await screen.findByRole('heading', { name: 'Historique' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Profil' }))
    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }))
    expect(await screen.findByRole('heading', { name: 'Paramètres' })).toBeTruthy()
  })

  it('persiste les paramètres modifiés dans localStorage', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }))
    expect(await screen.findByRole('heading', { name: 'Paramètres' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Modèle/), { target: { value: 'modele-test' } })
    fireEvent.click(screen.getByLabelText(/Mode démo/))
    const brut = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    expect(brut).toBeTruthy()
    const parsed = JSON.parse(brut as string)
    expect(parsed.model).toBe('modele-test')
    expect(parsed.demoMode).toBe(false)
  })
})
