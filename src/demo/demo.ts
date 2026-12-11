import type { Settings } from '../settings/settings'

export function isDemoMode(settings: Settings): boolean {
  if (import.meta.env.VITE_FORCE_DEMO === 'true') return true
  return settings.demoMode
}
