import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, type Settings } from '../settings/settings'
import { DEMO_CATALOG } from '../demo/catalog'
import { HttpError } from './relay'
import { useSessionEngine, type PendingSession } from './useSessionEngine'

vi.mock('./relay', async (importOriginal) => {
  const mod = await importOriginal<typeof import('./relay')>()
  return { ...mod, streamChat: vi.fn() }
})

import { streamChat } from './relay'

const mockStream = vi.mocked(streamChat)

const realSettings: Settings = { ...DEFAULT_SETTINGS, demoMode: false }
const demoSettings: Settings = { ...DEFAULT_SETTINGS, demoMode: true }

async function avancer(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms)
  })
}

function dernierMessage() {
  const calls = mockStream.mock.calls
  const messages = calls[calls.length - 1][0].messages
  return messages[messages.length - 1].content
}

describe('useSessionEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    mockStream.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  describe('correctif 1 : erreurs affichées, pas de faux timeout de stream ancien', () => {
    it('stream rejeté (401) → erreur affichée, puis relance réussie → erreur disparue', async () => {
      mockStream.mockImplementation(
        () => new Promise((_, rej) => setTimeout(() => rej(new HttpError(401)), 100)),
      )
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      await avancer(200)
      expect(result.current.error?.kind).toBe('auth')

      mockStream.mockImplementation(() => new Promise((res) => setTimeout(res, 50)))
      act(() => result.current.react('continue'))
      await avancer(200)
      expect(result.current.error).toBeNull()
      expect(mockStream.mock.calls.length).toBeGreaterThanOrEqual(2)
      const msgsRelance = mockStream.mock.calls[1][0].messages
      expect(msgsRelance[msgsRelance.length - 1].content).toContain('😂')
    })

    it('le rejet d’un stream ancien (génération périmée) n’affiche aucune erreur', async () => {
      let rejOld!: (e: unknown) => void
      mockStream.mockImplementationOnce(
        () => new Promise((_, rej) => setTimeout(() => (rejOld = rej), 0)),
      )
      mockStream.mockImplementation(() => new Promise((res) => setTimeout(res, 50)))
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      act(() => result.current.react('change'))
      await avancer(100)
      expect(mockStream.mock.calls.length).toBeGreaterThanOrEqual(2)
      const msgsRelance = mockStream.mock.calls[1][0].messages
      expect(msgsRelance[msgsRelance.length - 1].content).toContain('😐')
      await act(async () => {
        rejOld(new DOMException('timeout', 'AbortError'))
      })
      expect(result.current.error).toBeNull()
    })
  })

  describe('correctif 2 : finale démo dans les 15 dernières secondes', () => {
    const finales = DEMO_CATALOG.map((c) => c.finale)
    const aUneFinale = (segments: string[]) => segments.some((s) => finales.includes(s))

    it('duration=180 : aucune finale à 16 s restantes, finale à 15 s', async () => {
      vi.stubEnv('VITE_DEMO_DURATION_SECONDS', '180')
      const { result } = renderHook(() => useSessionEngine(true, demoSettings, vi.fn()))
      await avancer(164_000)
      expect(result.current.timeLeft).toBe(16)
      expect(aUneFinale(result.current.segments)).toBe(false)
      await avancer(1_000)
      expect(result.current.timeLeft).toBe(15)
      expect(aUneFinale(result.current.segments)).toBe(true)
    })

    it('duration=8 : la finale apparaît avant la fin', async () => {
      vi.stubEnv('VITE_DEMO_DURATION_SECONDS', '8')
      const { result } = renderHook(() => useSessionEngine(true, demoSettings, vi.fn()))
      await avancer(6_000)
      expect(result.current.timeLeft).toBe(2)
      expect(aUneFinale(result.current.segments)).toBe(true)
      await avancer(3_000)
      expect(result.current.phase).toBe('done')
    })
  })

  describe('correctif 3 : session réelle non passive', () => {
    it('fin de tour naturelle → nouvelle salve, puis nudge de clôture à 20 s, puis plus de relance, puis notation à 0:00', async () => {
      mockStream.mockImplementation(() => new Promise((res) => setTimeout(res, 5_000)))
      const onFinish = vi.fn()
      renderHook(() => useSessionEngine(false, realSettings, onFinish))
      await avancer(6_000)
      expect(mockStream).toHaveBeenCalledTimes(2)
      expect(dernierMessage()).toContain('nouvelle salve')

      await avancer(156_000)
      expect(dernierMessage()).toContain('clôture avec ta meilleure chute')
      const appelsApresCloture = mockStream.mock.calls.length
      await avancer(10_000)
      expect(mockStream.mock.calls.length).toBe(appelsApresCloture)

      await avancer(20_000)
      expect(onFinish).toHaveBeenCalledTimes(1)
    })

    it('réaction pendant la fenêtre → nouveau stream avec le message 😂', async () => {
      mockStream.mockImplementation(() => new Promise(() => {}))
      const { result } = renderHook(() => useSessionEngine(false, realSettings, vi.fn()))
      act(() => result.current.react('continue'))
      expect(mockStream).toHaveBeenCalledTimes(2)
      expect(dernierMessage()).toContain('😂')
    })
  })

  describe('correctif 4 : raisons de fin explicites', () => {
    it('stop() → onFinish appelé (notation)', async () => {
      mockStream.mockImplementation(() => new Promise(() => {}))
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      act(() => result.current.stop())
      expect(onFinish).toHaveBeenCalledTimes(1)
      expect(result.current.phase).toBe('done')
    })

    it('démontage (sortie NavBar) → finish("leave") sans onFinish', async () => {
      mockStream.mockImplementation(() => new Promise(() => {}))
      const onFinish = vi.fn()
      const { unmount } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      unmount()
      expect(onFinish).not.toHaveBeenCalled()
    })
  })

  describe('lot 3 : profil + anti-répétition injectés dans le brief', () => {
    const deuxSessions = [
      {
        id: 's2',
        dateISO: '2026-12-11T11:00:00.000Z',
        rating: 9,
        bits: [{ type: 'blague', label: 'Blague — le plongeur' }],
        reactions: ['😂'],
      },
      {
        id: 's1',
        dateISO: '2026-12-10T11:00:00.000Z',
        rating: 8,
        bits: [{ type: 'histoire', label: 'Histoire — le grille-pain fusé' }],
        reactions: [],
      },
    ]

    it('session réelle : le brief du stream contient la section profil et les bits déjà servis', async () => {
      window.localStorage.setItem('hahaha.sessions.v1', JSON.stringify(deuxSessions))
      window.localStorage.setItem(
        'hahaha.profile.v1',
        JSON.stringify({
          tone: 'adore : blague',
          themes: ['blague'],
          styles: ['blague'],
          absurdity: 9,
          manualOverrides: ['tone'],
        }),
      )
      mockStream.mockImplementation(() => new Promise(() => {}))
      renderHook(() => useSessionEngine(false, realSettings, vi.fn()))
      await avancer(50)
      expect(mockStream).toHaveBeenCalledTimes(1)
      const brief = mockStream.mock.calls[0][0].messages[0].content
      expect(brief).toContain('Profil d’humour de l’utilisateur :')
      expect(brief).toContain('- Ton : adore : blague')
      expect(brief).toContain('volontés explicites')
      expect(brief).toContain('Bits déjà servis — ne jamais re-servir ni en paraphraser un :')
      expect(brief).toContain('- Blague — le plongeur')
      expect(brief).toContain('- Histoire — le grille-pain fusé')
      expect(brief).toContain('Dernière note de la session précédente : 9/10')
    })

    it('sans profil ni sessions stockés, le brief n’a ni section profil ni anti-répétition', async () => {
      mockStream.mockImplementation(() => new Promise(() => {}))
      renderHook(() => useSessionEngine(false, realSettings, vi.fn()))
      await avancer(50)
      const brief = mockStream.mock.calls[0][0].messages[0].content
      expect(brief).not.toContain('Profil d’humour')
      expect(brief).not.toContain('Bits déjà servis')
    })

    it('mode démo : aucun appel stream, le brief n’est jamais envoyé (DemoEngine inchangé)', async () => {
      renderHook(() => useSessionEngine(true, demoSettings, vi.fn()))
      await avancer(1_000)
      expect(mockStream).not.toHaveBeenCalled()
    })
  })

  describe('capture des bits en session réelle', () => {
    it('chaque salve assistant terminée enregistre un bit { type, label }', async () => {
      let appels = 0
      mockStream.mockImplementation(({ onDelta }) => {
        appels += 1
        if (appels === 1) {
          onDelta('Devinette : qu’est-ce qui est jaune et qui attend ?\n')
          onDelta('Réponse : Jonathan.')
          return Promise.resolve()
        }
        return new Promise(() => {})
      })
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      await avancer(100)
      expect(mockStream).toHaveBeenCalledTimes(2)
      act(() => result.current.stop())
      expect(onFinish).toHaveBeenCalledTimes(1)
      const pending = onFinish.mock.calls[0][0] as PendingSession
      expect(pending.bits).toEqual([
        { type: 'devinette', label: 'Devinette : qu’est-ce qui est jaune et qui attend ?' },
      ])
    })

    it('salve sans mot-clé → type « ia », label tronqué à 80 caractères', async () => {
      let appels = 0
      mockStream.mockImplementation(({ onDelta }) => {
        appels += 1
        if (appels === 1) {
          onDelta('a'.repeat(120))
          return Promise.resolve()
        }
        return new Promise(() => {})
      })
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(false, realSettings, onFinish))
      await avancer(100)
      act(() => result.current.stop())
      const pending = onFinish.mock.calls[0][0] as PendingSession
      expect(pending.bits).toHaveLength(1)
      expect(pending.bits[0].type).toBe('ia')
      expect(pending.bits[0].label.length).toBeLessThanOrEqual(80)
    })

    it('mode démo : les bits viennent du DemoEngine, strictement inchangé', async () => {
      const onFinish = vi.fn()
      const { result } = renderHook(() => useSessionEngine(true, demoSettings, onFinish))
      await avancer(1_000)
      act(() => result.current.stop())
      const pending = onFinish.mock.calls[0][0] as PendingSession
      expect(pending.bits.length).toBeGreaterThan(0)
      expect(pending.bits[0].type).toBeTruthy()
      expect(pending.bits[0].label).toBeTruthy()
    })
  })
})
