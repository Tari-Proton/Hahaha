import { beforeEach, describe, expect, it } from 'vitest'
import { loadSessions, SESSIONS_STORAGE_KEY } from '../session/storage'
import { REACTION_LABELS, type SessionRecord } from '../session/types'
import {
  DEFAULT_PROFILE,
  PROFILE_STORAGE_KEY,
  deriveProfile,
  isProfileEmpty,
  loadProfile,
  refreshProfile,
  resetProfile,
  saveProfile,
  withManualOverride,
} from './profile'

function session(
  id: string,
  rating: number,
  bits: { type: string; label: string }[],
  reactions: string[] = [],
): SessionRecord {
  return { id, dateISO: '2026-12-11T10:00:00.000Z', rating, bits, reactions }
}

const LAUGH = REACTION_LABELS.continue

describe('chargement défensif du profil', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('retombe sur le profil par défaut si rien n’est stocké', () => {
    expect(loadProfile()).toEqual(DEFAULT_PROFILE)
  })

  it('retombe sur le profil par défaut si le JSON est invalide', () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, '{json corrompu')
    expect(loadProfile()).toEqual(DEFAULT_PROFILE)
  })

  it('retombe sur le profil par défaut si ce n’est pas un objet', () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify([1, 2]))
    expect(loadProfile()).toEqual(DEFAULT_PROFILE)
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify('texte'))
    expect(loadProfile()).toEqual(DEFAULT_PROFILE)
  })

  it('chaque champ manquant ou de mauvais type reprend sa valeur par défaut, sans exception', () => {
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ tone: 42, themes: 'blague', styles: [1, 'ok'], absurdity: 'haut' }),
    )
    const p = loadProfile()
    expect(p.tone).toBe('')
    expect(p.themes).toEqual([])
    expect(p.styles).toEqual([])
    expect(p.absurdity).toBe(5)
    expect(p.manualOverrides).toEqual([])
  })

  it('charge un profil valide et ignore les overrides inconnus', () => {
    const valide = {
      tone: 'adore : blague',
      themes: ['blague'],
      styles: ['histoire'],
      absurdity: 8,
      manualOverrides: ['tone', 'champ-inconnu'],
    }
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(valide))
    expect(loadProfile()).toEqual({ ...valide, manualOverrides: ['tone'] })
  })

  it('borne absurdity à un entier 0-10', () => {
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_PROFILE, absurdity: 42 }),
    )
    expect(loadProfile().absurdity).toBe(10)
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_PROFILE, absurdity: -3 }),
    )
    expect(loadProfile().absurdity).toBe(0)
  })

  it('persiste via saveProfile', () => {
    const p = { ...DEFAULT_PROFILE, tone: 'test', absurdity: 9, manualOverrides: ['tone'] }
    saveProfile(p)
    expect(loadProfile()).toEqual(p)
    expect(window.localStorage.getItem(PROFILE_STORAGE_KEY)).toBe(JSON.stringify(p))
  })
})

describe('deriveProfile (pur, déterministe, aucun appel IA)', () => {
  it('moins de 2 sessions → profil par défaut', () => {
    expect(deriveProfile([])).toEqual(DEFAULT_PROFILE)
    expect(deriveProfile([session('a', 10, [{ type: 'blague', label: 'B1' }], [LAUGH])])).toEqual(
      DEFAULT_PROFILE,
    )
  })

  it('thèmes = veines (bit.type) de moyenne ≥ 7, triées par moyenne décroissante, top 3', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }, { type: 'histoire', label: 'H1' }], [LAUGH]),
      session('b', 8, [{ type: 'blague', label: 'B2' }, { type: 'devinette', label: 'D1' }]),
      session('c', 7, [{ type: 'histoire', label: 'H2' }, { type: 'fausse-news', label: 'F1' }]),
      session('d', 4, [{ type: 'devinette', label: 'D2' }, { type: 'mini-scene', label: 'M1' }]),
      session('e', 10, [{ type: 'mini-scene', label: 'M2' }]),
    ]
    // moyennes : blague 8,5 ; histoire 8 ; fausse-news 7 ; mini-scene 7 ; devinette 6
    // à égalité 7, l'ordre alphabétique départage : fausse-news avant mini-scene
    const p = deriveProfile(sessions)
    expect(p.themes).toEqual(['blague', 'histoire', 'fausse-news'])
  })

  it('une veine à moyenne < 7 est exclue des thèmes', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }]),
      session('b', 2, [{ type: 'devinette', label: 'D1' }]),
    ]
    expect(deriveProfile(sessions).themes).toEqual(['blague'])
  })

  it('styles = types des bits des sessions ayant déclenché le plus de 😂', () => {
    const sessions = [
      session('a', 5, [{ type: 'blague', label: 'B1' }], [LAUGH, LAUGH, LAUGH]),
      session('b', 6, [{ type: 'histoire', label: 'H1' }, { type: 'blague', label: 'B2' }], [LAUGH]),
      session('c', 7, [{ type: 'devinette', label: 'D1' }], [LAUGH, LAUGH, LAUGH]),
    ]
    const p = deriveProfile(sessions)
    expect([...p.styles].sort()).toEqual(['blague', 'devinette'])
  })

  it('aucun 😂 → styles vide', () => {
    const sessions = [
      session('a', 8, [{ type: 'blague', label: 'B1' }], ['😐']),
      session('b', 8, [{ type: 'blague', label: 'B2' }]),
    ]
    expect(deriveProfile(sessions).styles).toEqual([])
  })

  it('absurdity = entier 0-10 orienté par les types les mieux notés', () => {
    const sessions = [
      session('a', 9, [{ type: 'histoire', label: 'H1' }, { type: 'blague', label: 'B1' }]),
      session('b', 3, [{ type: 'blague', label: 'B2' }]),
    ]
    // blague : (9+3)/2 = 6 ; histoire : 9 → max 9
    const p = deriveProfile(sessions)
    expect(p.absurdity).toBe(9)
    expect(Number.isInteger(p.absurdity)).toBe(true)
  })

  it('tone = phrase générée localement depuis les thèmes', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }, { type: 'histoire', label: 'H1' }]),
      session('b', 8, [{ type: 'blague', label: 'B2' }]),
    ]
    // histoire : moyenne 9 ; blague : moyenne 8,5 → tri décroissant
    expect(deriveProfile(sessions).tone).toBe('adore : histoire, blague')
    const pasDeTheme = [
      session('a', 3, [{ type: 'blague', label: 'B1' }]),
      session('b', 4, [{ type: 'x', label: 'X' }]),
    ]
    expect(deriveProfile(pasDeTheme).tone).toBe('')
  })

  it('idempotent : même entrée → même sortie', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }], [LAUGH]),
      session('b', 7, [{ type: 'histoire', label: 'H1' }], [LAUGH, LAUGH]),
      session('c', 8, [{ type: 'blague', label: 'B2' }]),
    ]
    expect(deriveProfile(sessions)).toEqual(deriveProfile([...sessions]))
  })
})

describe('gel des champs manuels (manualOverrides)', () => {
  it('refreshProfile recalcule tout sauf les champs gelés', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }], [LAUGH]),
      session('b', 8, [{ type: 'histoire', label: 'H1' }], [LAUGH]),
    ]
    const manuel: typeof DEFAULT_PROFILE = {
      tone: 'mon ton à moi',
      themes: ['custom'],
      styles: [],
      absurdity: 2,
      manualOverrides: ['tone', 'themes', 'absurdity'],
    }
    const next = refreshProfile(sessions, manuel)
    expect(next.tone).toBe('mon ton à moi')
    expect(next.themes).toEqual(['custom'])
    expect(next.absurdity).toBe(2)
    expect(next.styles).toEqual(deriveProfile(sessions).styles)
    expect(next.manualOverrides).toEqual(['tone', 'themes', 'absurdity'])
  })

  it('refreshProfile sans override = recalcul complet déterministe', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }], [LAUGH]),
      session('b', 8, [{ type: 'blague', label: 'B2' }], [LAUGH]),
    ]
    const a = refreshProfile(sessions, DEFAULT_PROFILE)
    const b = refreshProfile(sessions, a)
    expect(a).toEqual(b)
    expect(a.themes).toEqual(['blague'])
  })

  it('withManualOverride marque le champ une seule fois', () => {
    let p = withManualOverride(DEFAULT_PROFILE, 'tone', 'aaa')
    p = withManualOverride(p, 'tone', 'bbb')
    expect(p.tone).toBe('bbb')
    expect(p.manualOverrides).toEqual(['tone'])
    p = withManualOverride(p, 'absurdity', 0)
    expect(p.manualOverrides).toEqual(['tone', 'absurdity'])
  })
})

describe('reset', () => {
  it('resetProfile vide les overrides et recalcule depuis les sessions', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }], [LAUGH]),
      session('b', 8, [{ type: 'blague', label: 'B2' }], [LAUGH]),
    ]
    const manuel = { ...DEFAULT_PROFILE, tone: 'manuel', manualOverrides: ['tone'] }
    const reset = resetProfile(sessions)
    expect(reset.manualOverrides).toEqual([])
    expect(reset.tone).toBe(deriveProfile(sessions).tone)
    expect(manuel.tone).toBe('manuel')
  })
})

describe('isProfileEmpty', () => {
  it('vide = ton vide, pas de thèmes, pas de styles, absurdité par défaut', () => {
    expect(isProfileEmpty(DEFAULT_PROFILE)).toBe(true)
    expect(isProfileEmpty({ ...DEFAULT_PROFILE, tone: 'x' })).toBe(false)
    expect(isProfileEmpty({ ...DEFAULT_PROFILE, themes: ['blague'] })).toBe(false)
    expect(isProfileEmpty({ ...DEFAULT_PROFILE, absurdity: 9 })).toBe(false)
  })
})

describe('dérivation depuis hahaha.sessions.v1', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('deux sessions notées dans le storage produisent un profil dérivé', () => {
    const sessions = [
      session('a', 9, [{ type: 'blague', label: 'B1' }], [LAUGH]),
      session('b', 8, [{ type: 'blague', label: 'B2' }], [LAUGH, LAUGH]),
    ]
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions))
    const p = deriveProfile(loadSessions())
    expect(p.themes).toEqual(['blague'])
    expect(p.styles).toEqual(['blague'])
    expect(p.absurdity).toBe(9)
  })
})
