export interface Settings {
  apiKey: string
  model: string
  relayUrl: string
  demoMode: boolean
}

export const SETTINGS_STORAGE_KEY = 'hahaha.settings.v1'

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  model: 'mistral-large-latest',
  relayUrl: 'https://hahaha-relay.VOTRE-SOUS-DOMAINE.workers.dev',
  demoMode: true,
}

export function loadSettings(storage: Storage = window.localStorage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : DEFAULT_SETTINGS.apiKey,
      model:
        typeof parsed.model === 'string' && parsed.model.length > 0
          ? parsed.model
          : DEFAULT_SETTINGS.model,
      relayUrl:
        typeof parsed.relayUrl === 'string' && parsed.relayUrl.length > 0
          ? parsed.relayUrl
          : DEFAULT_SETTINGS.relayUrl,
      demoMode:
        typeof parsed.demoMode === 'boolean' ? parsed.demoMode : DEFAULT_SETTINGS.demoMode,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings, storage: Storage = window.localStorage): void {
  storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
}
