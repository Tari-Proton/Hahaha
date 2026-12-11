import type { SessionRecord } from '../session/types'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function dayKeyFromISO(dateISO: string): string | null {
  const date = new Date(dateISO)
  if (Number.isNaN(date.getTime())) return null
  return localDayKey(date)
}

export function computeStreak(sessions: SessionRecord[], now: Date = new Date()): number {
  const days = new Set<string>()
  for (const session of sessions) {
    const key = dayKeyFromISO(session.dateISO)
    if (key) days.add(key)
  }
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!days.has(localDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streak = 0
  while (days.has(localDayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function averageRating(sessions: SessionRecord[]): number | null {
  if (sessions.length === 0) return null
  const total = sessions.reduce((sum, s) => sum + s.rating, 0)
  return total / sessions.length
}

export function bestRating(sessions: SessionRecord[]): number | null {
  if (sessions.length === 0) return null
  return sessions.reduce((best, s) => Math.max(best, s.rating), sessions[0].rating)
}

export function formatNote(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1).replace('.', ',')
}

export function formatSessionDate(dateISO: string): string {
  const date = new Date(dateISO)
  if (Number.isNaN(date.getTime())) return dateISO
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function sessionVeines(session: SessionRecord): string[] {
  const seen = new Set<string>()
  for (const bit of session.bits) {
    if (bit.type) seen.add(bit.type)
  }
  return [...seen]
}
