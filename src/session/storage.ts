import type { SessionRecord } from './types'

export const SESSIONS_STORAGE_KEY = 'hahaha.sessions.v1'

function isValidRecord(value: unknown): value is SessionRecord {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    typeof r.id === 'string' &&
    typeof r.dateISO === 'string' &&
    typeof r.rating === 'number' &&
    Number.isInteger(r.rating) &&
    r.rating >= 0 &&
    r.rating <= 10 &&
    Array.isArray(r.bits) &&
    Array.isArray(r.reactions) &&
    r.reactions.every((x) => typeof x === 'string')
  )
}

export function loadSessions(storage: Storage = window.localStorage): SessionRecord[] {
  try {
    const raw = storage.getItem(SESSIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidRecord)
  } catch {
    return []
  }
}

export function saveSession(
  session: SessionRecord,
  storage: Storage = window.localStorage,
): SessionRecord[] {
  const next = [session, ...loadSessions(storage)]
  storage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next))
  return next
}

export function lastSession(sessions: SessionRecord[]): SessionRecord | undefined {
  return sessions[0]
}

export function newSessionId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `session-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
