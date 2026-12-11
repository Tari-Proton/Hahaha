import { afterEach, describe, expect, it } from 'vitest'
import type { SessionRecord } from '../session/types'
import {
  averageRating,
  bestRating,
  computeStreak,
  dayKeyFromISO,
  formatNote,
  formatSessionDate,
  localDayKey,
  sessionVeines,
} from './stats'

function makeSession(date: Date, rating = 8): SessionRecord {
  return { id: `s-${date.getTime()}`, dateISO: date.toISOString(), rating, bits: [], reactions: [] }
}

function localDate(year: number, month: number, day: number, hour = 12, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute, 0, 0)
}

const NOW = localDate(2026, 12, 11, 15, 30)

describe('dayKeyFromISO — jour calendaire local, pas UTC', () => {
  const originalTZ = process.env.TZ
  afterEach(() => {
    process.env.TZ = originalTZ
  })

  it('convertit un dateISO en jour local (constructeur local)', () => {
    const d = localDate(2026, 12, 10, 23, 30)
    expect(dayKeyFromISO(d.toISOString())).toBe('2026-12-10')
  })

  it('un même instant UTC tombe sur des jours locaux différents selon le fuseau', () => {
    process.env.TZ = 'Pacific/Kiritimati'
    expect(dayKeyFromISO('2026-12-10T23:30:00.000Z')).toBe('2026-12-11')
    process.env.TZ = 'America/New_York'
    expect(dayKeyFromISO('2026-12-10T23:30:00.000Z')).toBe('2026-12-10')
    process.env.TZ = 'UTC'
    expect(dayKeyFromISO('2026-12-10T23:30:00.000Z')).toBe('2026-12-10')
  })

  it('ignore un dateISO invalide', () => {
    expect(dayKeyFromISO('pas-une-date')).toBeNull()
  })

  it('localDayKey formate en local avec padding', () => {
    expect(localDayKey(localDate(2026, 1, 5))).toBe('2026-01-05')
  })
})

describe('computeStreak', () => {
  it('aucune session = streak 0', () => {
    expect(computeStreak([], NOW)).toBe(0)
  })

  it('session aujourd’hui = streak 1', () => {
    expect(computeStreak([makeSession(localDate(2026, 12, 11, 9))], NOW)).toBe(1)
  })

  it('plusieurs sessions le même jour comptent pour un seul jour', () => {
    const sessions = [
      makeSession(localDate(2026, 12, 11, 8)),
      makeSession(localDate(2026, 12, 11, 14)),
      makeSession(localDate(2026, 12, 11, 22)),
    ]
    expect(computeStreak(sessions, NOW)).toBe(1)
  })

  it('jours consécutifs : aujourd’hui + hier + avant-hier = 3', () => {
    const sessions = [
      makeSession(localDate(2026, 12, 11)),
      makeSession(localDate(2026, 12, 10)),
      makeSession(localDate(2026, 12, 9)),
    ]
    expect(computeStreak(sessions, NOW)).toBe(3)
  })

  it('un jour sans session rompt le streak', () => {
    const sessions = [makeSession(localDate(2026, 12, 11)), makeSession(localDate(2026, 12, 9))]
    expect(computeStreak(sessions, NOW)).toBe(1)
  })

  it('le jour en cours ne compte que si une session est déjà notée aujourd’hui', () => {
    expect(computeStreak([makeSession(localDate(2026, 12, 10))], NOW)).toBe(1)
    expect(computeStreak([makeSession(localDate(2026, 12, 9))], NOW)).toBe(0)
  })

  it('le streak est calculé en jours locaux, pas UTC', () => {
    const now = new Date('2026-12-12T01:00:00.000Z')
    const sessions = [makeSession(new Date('2026-12-10T23:30:00.000Z'))]
    process.env.TZ = 'UTC'
    expect(computeStreak(sessions, now)).toBe(0)
    process.env.TZ = 'Pacific/Kiritimati'
    try {
      expect(computeStreak(sessions, now)).toBe(1)
    } finally {
      process.env.TZ = 'UTC'
    }
  })
})

describe('moyenne et meilleure note', () => {
  it('moyenne de plusieurs sessions', () => {
    expect(averageRating([makeSession(NOW, 8), makeSession(NOW, 4)])).toBe(6)
    expect(averageRating([makeSession(NOW, 7), makeSession(NOW, 8)])).toBe(7.5)
  })

  it('moyenne nulle sans session', () => {
    expect(averageRating([])).toBeNull()
  })

  it('meilleure note', () => {
    expect(bestRating([makeSession(NOW, 3), makeSession(NOW, 9), makeSession(NOW, 7)])).toBe(9)
    expect(bestRating([])).toBeNull()
  })
})

describe('formatage', () => {
  it('formatNote : entier sans décimale, sinon une décimale à la française', () => {
    expect(formatNote(8)).toBe('8')
    expect(formatNote(7.5)).toBe('7,5')
  })

  it('formatSessionDate produit une date locale lisible', () => {
    const text = formatSessionDate(localDate(2026, 12, 11, 15, 30).toISOString())
    expect(text).toContain('2026')
    expect(text).toContain('11')
  })

  it('sessionVeines dédoublonne les types de bits', () => {
    const session: SessionRecord = {
      id: 's',
      dateISO: NOW.toISOString(),
      rating: 8,
      bits: [
        { type: 'blague', label: 'Blague — le plongeur' },
        { type: 'blague', label: 'Blague — l’escargot' },
        { type: 'histoire', label: 'Histoire absurde — le grille-pain' },
      ],
      reactions: [],
    }
    expect(sessionVeines(session)).toEqual(['blague', 'histoire'])
  })
})
