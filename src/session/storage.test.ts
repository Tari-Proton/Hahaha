import { beforeEach, describe, expect, it } from 'vitest'
import { SESSIONS_STORAGE_KEY, lastSession, loadSessions, saveSession } from './storage'
import type { SessionRecord } from './types'

function sampleSession(rating: number): SessionRecord {
  return {
    id: `s-${rating}`,
    dateISO: '2026-12-11T10:00:00.000Z',
    rating,
    bits: [{ type: 'blague', label: 'Blague test' }],
    reactions: ['😂', '😐'],
  }
}

describe('persistance des sessions', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('persiste une session notée et la recharge', () => {
    saveSession(sampleSession(8))
    const sessions = loadSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0]).toEqual(sampleSession(8))
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY)
    expect(raw).toBe(JSON.stringify([sampleSession(8)]))
  })

  it('place la session la plus récente en tête et expose la dernière note', () => {
    saveSession(sampleSession(3))
    saveSession(sampleSession(9))
    const sessions = loadSessions()
    expect(sessions.map((s) => s.rating)).toEqual([9, 3])
    expect(lastSession(sessions)?.rating).toBe(9)
  })

  it('rejette les entrées invalides et retombe sur [] si le JSON est corrompu', () => {
    window.localStorage.setItem(
      SESSIONS_STORAGE_KEY,
      JSON.stringify([sampleSession(7), { id: 1, rating: 99 }, null]),
    )
    expect(loadSessions().map((s) => s.rating)).toEqual([7])
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, '{cassé')
    expect(loadSessions()).toEqual([])
  })
})
