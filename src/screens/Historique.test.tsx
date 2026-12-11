import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Historique from './Historique'
import { saveSession } from '../session/storage'

describe('Historique complet', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('état vide clair et drôle quand aucune session', () => {
    render(<Historique />)
    expect(screen.getByRole('heading', { name: 'Historique' })).toBeTruthy()
    expect(screen.getByText(/Aucune session pour l’instant/)).toBeTruthy()
    expect(screen.queryByText(/Moyenne générale/)).toBeNull()
  })

  it('liste les sessions avec date, note et veines, plus moyenne et mini-stats', () => {
    const now = new Date()
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 9)
    saveSession({
      id: 's-old',
      dateISO: yesterday.toISOString(),
      rating: 5,
      bits: [{ type: 'blague', label: 'Blague — l’escargot' }],
      reactions: [],
    })
    saveSession({
      id: 's-new',
      dateISO: now.toISOString(),
      rating: 9,
      bits: [
        { type: 'histoire', label: 'Histoire absurde — le réfrigérateur' },
        { type: 'devinette', label: 'Devinette tordue' },
      ],
      reactions: ['😂'],
    })

    render(<Historique />)
    expect(screen.getByText('Moyenne générale : 7/10')).toBeTruthy()
    expect(screen.getByText('2 sessions')).toBeTruthy()
    expect(screen.getByText('Meilleure note : 9/10')).toBeTruthy()
    expect(screen.getByText('9/10')).toBeTruthy()
    expect(screen.getByText('5/10')).toBeTruthy()
    expect(screen.getByText(/Veines jouées : histoire, devinette/)).toBeTruthy()
    expect(screen.getByText(/Veines jouées : blague/)).toBeTruthy()
    expect(screen.getAllByText(/Veines jouées|20\d\d/).length).toBeGreaterThanOrEqual(3)
  })
})
