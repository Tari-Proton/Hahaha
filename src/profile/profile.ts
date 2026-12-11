import { REACTION_LABELS, type SessionRecord } from '../session/types'

export const PROFILE_STORAGE_KEY = 'hahaha.profile.v1'

export const PROFILE_FIELDS = ['tone', 'themes', 'styles', 'absurdity'] as const

export type ProfileField = (typeof PROFILE_FIELDS)[number]

export interface HumorProfile {
  tone: string
  themes: string[]
  styles: string[]
  absurdity: number
  manualOverrides: string[]
}

export function defaultProfile(): HumorProfile {
  return { tone: '', themes: [], styles: [], absurdity: 5, manualOverrides: [] }
}

export const DEFAULT_PROFILE: HumorProfile = defaultProfile()

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((x) => typeof x === 'string')
}

function clampAbsurdity(value: number): number {
  return Math.min(10, Math.max(0, Math.round(value)))
}

export function loadProfile(storage: Storage = window.localStorage): HumorProfile {
  try {
    const raw = storage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return defaultProfile()
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return defaultProfile()
    const p = parsed as Record<string, unknown>
    return {
      tone: typeof p.tone === 'string' ? p.tone : DEFAULT_PROFILE.tone,
      themes: isStringArray(p.themes) ? [...p.themes] : [...DEFAULT_PROFILE.themes],
      styles: isStringArray(p.styles) ? [...p.styles] : [...DEFAULT_PROFILE.styles],
      absurdity:
        typeof p.absurdity === 'number' && Number.isFinite(p.absurdity)
          ? clampAbsurdity(p.absurdity)
          : DEFAULT_PROFILE.absurdity,
      manualOverrides: isStringArray(p.manualOverrides)
        ? p.manualOverrides.filter((f) => (PROFILE_FIELDS as readonly string[]).includes(f))
        : [],
    }
  } catch {
    return defaultProfile()
  }
}

export function saveProfile(profile: HumorProfile, storage: Storage = window.localStorage): void {
  storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
}

export function isProfileEmpty(profile: HumorProfile): boolean {
  return (
    profile.tone === '' &&
    profile.themes.length === 0 &&
    profile.styles.length === 0 &&
    profile.absurdity === DEFAULT_PROFILE.absurdity
  )
}

function averageRatingByType(sessions: SessionRecord[]): Map<string, number> {
  const totals = new Map<string, { sum: number; count: number }>()
  for (const session of sessions) {
    const types = new Set(session.bits.map((b) => b.type).filter((t) => t.length > 0))
    for (const type of types) {
      const entry = totals.get(type) ?? { sum: 0, count: 0 }
      entry.sum += session.rating
      entry.count += 1
      totals.set(type, entry)
    }
  }
  const averages = new Map<string, number>()
  for (const [type, { sum, count }] of totals) {
    averages.set(type, count > 0 ? sum / count : 0)
  }
  return averages
}

function deriveThemes(averages: Map<string, number>): string[] {
  return [...averages.entries()]
    .filter(([, avg]) => avg >= 7)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([type]) => type)
}

function deriveStyles(sessions: SessionRecord[]): string[] {
  const laughs = sessions.map(
    (s) => s.reactions.filter((r) => r === REACTION_LABELS.continue).length,
  )
  const max = Math.max(...laughs)
  if (max === 0) return []
  const counts = new Map<string, number>()
  sessions.forEach((session, i) => {
    if (laughs[i] !== max) return
    for (const type of new Set(session.bits.map((b) => b.type).filter((t) => t.length > 0))) {
      counts.set(type, (counts.get(type) ?? 0) + 1)
    }
  })
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([type]) => type)
}

function deriveAbsurdity(averages: Map<string, number>): number {
  if (averages.size === 0) return DEFAULT_PROFILE.absurdity
  return clampAbsurdity(Math.max(...averages.values()))
}

export function deriveProfile(sessions: SessionRecord[]): HumorProfile {
  if (sessions.length < 2) return defaultProfile()
  const averages = averageRatingByType(sessions)
  const themes = deriveThemes(averages)
  const styles = deriveStyles(sessions)
  const absurdity = deriveAbsurdity(averages)
  const tone = themes.length > 0 ? `adore : ${themes.join(', ')}` : ''
  return { tone, themes, styles, absurdity, manualOverrides: [] }
}

export function refreshProfile(sessions: SessionRecord[], previous: HumorProfile): HumorProfile {
  const derived = deriveProfile(sessions)
  const frozen = new Set(previous.manualOverrides)
  return {
    tone: frozen.has('tone') ? previous.tone : derived.tone,
    themes: frozen.has('themes') ? [...previous.themes] : derived.themes,
    styles: frozen.has('styles') ? [...previous.styles] : derived.styles,
    absurdity: frozen.has('absurdity') ? previous.absurdity : derived.absurdity,
    manualOverrides: [...previous.manualOverrides],
  }
}

export function withManualOverride<T extends ProfileField>(
  profile: HumorProfile,
  field: T,
  value: HumorProfile[T],
): HumorProfile {
  const manualOverrides = profile.manualOverrides.includes(field)
    ? profile.manualOverrides
    : [...profile.manualOverrides, field]
  return { ...profile, [field]: value, manualOverrides }
}

export function resetProfile(sessions: SessionRecord[]): HumorProfile {
  return { ...deriveProfile(sessions), manualOverrides: [] }
}
