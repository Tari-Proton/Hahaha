import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Accueil from './Accueil'
import { SettingsProvider } from '../settings/SettingsContext'
import { SESSIONS_STORAGE_KEY, saveSession } from '../session/storage'
import type { SessionRecord } from '../session/types'

function renderAccueil() {
  return render(
    <SettingsProvider>
      <Accueil onLancer={() => {}} />
    </SettingsProvider>,
  )
}

function seedSession(date: Date, rating: number, bits: SessionRecord['bits'] = []): SessionRecord {
  const session: SessionRecord = {
    id: `s-${date.getTime()}-${rating}`,
    dateISO: date.toISOString(),
    rating,
    bits,
    reactions: [],
  }
  saveSession(session)
  return session
}

describe('Accueil complet', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('état vide : bouton LANCER, invitation à la première session, pas de streak à 0', () => {
    renderAccueil()
    expect(screen.getByRole('button', { name: 'LANCER' })).toBeTruthy()
    expect(screen.queryByText(/d’affilée/)).toBeNull()
    expect(screen.getByText(/première dose de rire t’attend/)).toBeTruthy()
    expect(screen.queryByText(/Moyenne :/)).toBeNull()
    expect(screen.queryByText(/Dernière note :/)).toBeNull()
  })

  it('affiche streak, moyenne, dernière note et aperçu de la dernière session', () => {
    const today = new Date()
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 10)
    seedSession(yesterday, 6)
    seedSession(today, 8)
    seedSession(today, 10, [
      { type: 'blague', label: 'Blague — le plongeur' },
      { type: 'histoire', label: 'Histoire absurde — le grille-pain' },
    ])
    expect(JSON.parse(window.localStorage.getItem(SESSIONS_STORAGE_KEY) ?? '[]')).toHaveLength(3)

    renderAccueil()
    expect(screen.getByRole('button', { name: 'LANCER' })).toBeTruthy()
    expect(screen.getByText('🔥 2 jours d’affilée')).toBeTruthy()
    expect(screen.getByText('Moyenne : 8/10')).toBeTruthy()
    expect(screen.getByText('Dernière note : 10/10')).toBeTruthy()
    expect(screen.getByText(/Dernière session :/)).toBeTruthy()
    expect(screen.getByText(/veines : blague, histoire/)).toBeTruthy()
  })

  it('streak au singulier avec une seule session aujourd’hui', () => {
    seedSession(new Date(), 7)
    renderAccueil()
    expect(screen.getByText('🔥 1 jour d’affilée')).toBeTruthy()
    expect(screen.getByText('Moyenne : 7/10')).toBeTruthy()
  })
})
