import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, type Settings } from '../settings/settings'
import { DEMO_CATALOG } from '../demo/catalog'
import { HttpError } from './relay'
import { useSessionEngine } from './useSessionEngine'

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
})
