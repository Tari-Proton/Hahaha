import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { SettingsProvider } from './settings/SettingsContext'
import { SESSIONS_STORAGE_KEY } from './session/storage'

function renderApp() {
  return render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
}

async function avancer(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms)
  })
}

describe('parcours FULL en mode démo (équivalent e2e, jsdom)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('LANCER → 😂 → 😐 → ✍️ → notation → accueil avec dernière note, aucun lien externe', async () => {
    const { container } = renderApp()

    fireEvent.click(screen.getByRole('button', { name: 'LANCER' }))
    await avancer(50)
    expect(window.location.hash).toBe('#/session')
    expect(screen.getByRole('heading', { name: 'Session' })).toBeTruthy()
    expect(screen.getByLabelText('Temps restant').textContent).toMatch(/^3:00$/)

    await avancer(3000)
    const contenu = container.querySelector('main .whitespace-pre-wrap')
    expect(contenu?.textContent?.length).toBeGreaterThan(20)

    fireEvent.click(screen.getByRole('button', { name: 'Continue cette veine' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change de veine' }))
    fireEvent.click(screen.getByRole('button', { name: 'Répondre en quelques mots' }))
    fireEvent.change(screen.getByLabelText('Ta réponse en quelques mots'), {
      target: { value: 'encore !' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }))

    expect(container.querySelectorAll('main a[href^="http"], main a[href^="//"]')).toHaveLength(0)

    await avancer(180_000)
    await avancer(50)
    expect(screen.getByRole('heading', { name: 'Alors ?' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Note 8 sur 10' }))
    fireEvent.click(screen.getByRole('button', { name: 'Valider ma note' }))

    await avancer(50)
    expect(screen.getByRole('heading', { name: 'Ma dose du jour' })).toBeTruthy()
    expect(screen.getByText('Dernière note : 8/10')).toBeTruthy()

    const sessions = JSON.parse(window.localStorage.getItem(SESSIONS_STORAGE_KEY) ?? '[]')
    expect(sessions).toHaveLength(1)
    expect(sessions[0].rating).toBe(8)
    expect(sessions[0].reactions).toEqual(['😂', '😐', '✍️ encore !'])
    expect(sessions[0].bits.length).toBeGreaterThan(0)
  })

  it('sortie par la NavBar en cours de session = abandon sans notation, rien de persisté', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'LANCER' }))
    await avancer(50)
    expect(screen.getByRole('heading', { name: 'Session' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Historique' }))
    await avancer(50)
    expect(screen.getByRole('heading', { name: 'Historique' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Alors ?' })).toBeNull()
    expect(window.localStorage.getItem(SESSIONS_STORAGE_KEY)).toBeNull()
  })

  it('« j’arrête » mène à la notation', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'LANCER' }))
    await avancer(50)
    await avancer(1000)
    fireEvent.click(screen.getByRole('button', { name: 'j’arrête' }))
    await avancer(50)
    expect(screen.getByRole('heading', { name: 'Alors ?' })).toBeTruthy()
  })
})
