import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  loadSettings,
  saveSettings,
  type Settings,
} from './settings'

describe('persistance des paramètres', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('retourne les défauts quand rien n\u2019est stocké', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS.model).toBe('mistral-large-latest')
    expect(DEFAULT_SETTINGS.demoMode).toBe(true)
  })

  it('persiste puis recharge tous les champs', () => {
    const s: Settings = {
      apiKey: 'sk-test-locale',
      model: 'mistral-small-latest',
      relayUrl: 'https://relay.exemple.test',
      demoMode: false,
    }
    saveSettings(s)
    expect(loadSettings()).toEqual(s)
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBe(JSON.stringify(s))
  })

  it('retombe sur les défauts si le JSON stocké est corrompu', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, '{json invalide')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })

  it('ne journalise jamais la clé API', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    saveSettings({ ...DEFAULT_SETTINGS, apiKey: 'sk-ne-doit-pas-fuir' })
    loadSettings()
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
