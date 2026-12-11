export interface Bit {
  type: string
  label: string
}

export interface SessionRecord {
  id: string
  dateISO: string
  rating: number
  bits: Bit[]
  reactions: string[]
}

export type ReactionKind = 'continue' | 'change' | 'reply'

export const REACTION_LABELS: Record<ReactionKind, string> = {
  continue: '😂',
  change: '😐',
  reply: '✍️',
}

export const SESSION_DURATION_SECONDS = 180

export function demoDurationSeconds(): number {
  const raw = import.meta.env.VITE_DEMO_DURATION_SECONDS
  const parsed = raw ? Number.parseInt(raw, 10) : NaN
  return Number.isFinite(parsed) && parsed > 0 ? parsed : SESSION_DURATION_SECONDS
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}
