import { useCallback, useEffect, useRef, useState } from 'react'
import type { Settings } from '../settings/settings'
import { DemoEngine } from '../demo/demoEngine'
import { buildMessages, buildSystemBrief, reactionToUserMessage, type ChatMessage } from './brief'
import { classifyStreamError, streamChat, type StreamError } from './relay'
import { loadProfile } from '../profile/profile'
import { lastSession, loadSessions, newSessionId } from './storage'
import { bitFromSalve } from './veines'
import {
  REACTION_LABELS,
  SESSION_DURATION_SECONDS,
  demoDurationSeconds,
  formatClock,
  type Bit,
  type ReactionKind,
} from './types'

export interface PendingSession {
  id: string
  dateISO: string
  bits: Bit[]
  reactions: string[]
}

export type FinishReason = 'stop' | 'timeout' | 'leave'

const CLOSING_NUDGE_SECONDS = 20
const SALVE_NUDGE_MIN_SECONDS = 20

export interface SessionEngine {
  phase: 'running' | 'done'
  timeLeft: number
  segments: string[]
  error: StreamError | null
  react: (kind: ReactionKind, freeText?: string) => void
  stop: () => void
}

export function useSessionEngine(
  demo: boolean,
  settings: Settings,
  onFinish: (p: PendingSession) => void,
): SessionEngine {
  const duration = demo ? demoDurationSeconds() : SESSION_DURATION_SECONDS
  const [phase, setPhase] = useState<'running' | 'done'>('running')
  const [timeLeft, setTimeLeft] = useState(duration)
  const [segments, setSegments] = useState<string[]>([])
  const [error, setError] = useState<StreamError | null>(null)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish
  const reactImplRef = useRef<(kind: ReactionKind, freeText?: string) => void>(() => {})
  const stopImplRef = useRef<() => void>(() => {})

  useEffect(() => {
    setPhase('running')
    setTimeLeft(duration)
    setSegments([])
    setError(null)
    const start = Date.now()
    const reactions: string[] = []
    const bits: Bit[] = []
    const history: ChatMessage[] = []
    let currentAssistant = ''
    let abortCtrl: AbortController | null = null
    let generation = 0
    let finished = false
    let finaleSent = false
    let closingNudgeSent = false
    const demoEngine = demo ? new DemoEngine() : null

    const remaining = () => Math.max(0, duration - Math.floor((Date.now() - start) / 1000))

    const appendDelta = (text: string) =>
      setSegments((prev) => {
        if (prev.length === 0) return [text]
        const next = [...prev]
        next[next.length - 1] += text
        return next
      })
    const appendSegment = (text: string) => setSegments((prev) => [...prev, text])

    const finish = (reason: FinishReason = 'stop') => {
      if (finished) return
      finished = true
      generation += 1
      abortCtrl?.abort()
      setPhase('done')
      if (reason === 'leave') return
      onFinishRef.current({
        id: newSessionId(),
        dateISO: new Date().toISOString(),
        bits: demoEngine ? demoEngine.bits() : [...bits],
        reactions: [...reactions],
      })
    }

    const pushAssistantTurn = () => {
      if (currentAssistant.trim().length > 0) {
        if (!demoEngine) bits.push(bitFromSalve(currentAssistant))
        history.push({ role: 'assistant', content: currentAssistant })
      }
      currentAssistant = ''
    }

    const startStream = async () => {
      generation += 1
      const gen = generation
      abortCtrl?.abort()
      abortCtrl = new AbortController()
      setError(null)
      const s = settingsRef.current
      const sessions = loadSessions()
      const previousRating = lastSession(sessions)?.rating ?? null
      const recentBitLabels = sessions
        .slice(0, 5)
        .flatMap((session) => session.bits.map((b) => b.label))
        .slice(0, 20)
      const brief = buildSystemBrief({
        timeRemainingSec: remaining(),
        previousRating,
        recentReactions: [],
        profile: loadProfile(),
        recentBitLabels,
      })
      try {
        await streamChat({
          relayUrl: s.relayUrl,
          apiKey: s.apiKey,
          model: s.model,
          messages: buildMessages(brief, history),
          signal: abortCtrl.signal,
          onDelta: (delta) => {
            currentAssistant += delta
            appendDelta(delta)
          },
        })
        if (finished || gen !== generation) return
        const left = remaining()
        if (left <= 0) return
        pushAssistantTurn()
        if (left > SALVE_NUDGE_MIN_SECONDS) {
          history.push({
            role: 'user',
            content: `⏳ Il te reste ${formatClock(left)} : continue, nouvelle salve.`,
          })
        } else if (!closingNudgeSent) {
          closingNudgeSent = true
          history.push({
            role: 'user',
            content: '⏳ 20 secondes : clôture avec ta meilleure chute, puis termine.',
          })
        } else {
          return
        }
        startStream()
      } catch (err) {
        if (finished || gen !== generation) return
        setError(classifyStreamError(err))
      }
    }

    const react = (kind: ReactionKind, freeText?: string) => {
      if (finished) return
      reactions.push(kind === 'reply' && freeText ? `✍️ ${freeText}` : REACTION_LABELS[kind])
      if (demoEngine) {
        appendSegment(demoEngine.react(kind, freeText))
        return
      }
      pushAssistantTurn()
      history.push({ role: 'user', content: reactionToUserMessage(kind, freeText) })
      startStream()
    }

    reactImplRef.current = react
    stopImplRef.current = () => finish('stop')

    if (demoEngine) {
      let queue = demoEngine.openerText()
      const reveal = setInterval(() => {
        if (finished || queue.length === 0) return
        appendDelta(queue.slice(0, 4))
        queue = queue.slice(4)
      }, 30)
      const finaleThreshold = Math.min(15, Math.max(1, Math.floor(duration / 3)))
      const clock = setInterval(() => {
        const left = remaining()
        setTimeLeft(left)
        if (!finaleSent && left <= finaleThreshold) {
          finaleSent = true
          appendSegment(demoEngine.finaleText())
        }
        if (left <= 0) finish('timeout')
      }, 250)
      return () => {
        clearInterval(reveal)
        clearInterval(clock)
        finish('leave')
      }
    }

    const clock = setInterval(() => {
      const left = remaining()
      setTimeLeft(left)
      if (left <= 0) {
        finish('timeout')
        return
      }
      if (left <= CLOSING_NUDGE_SECONDS && !closingNudgeSent) {
        closingNudgeSent = true
        pushAssistantTurn()
        history.push({
          role: 'user',
          content: '⏳ 20 secondes : clôture avec ta meilleure chute, puis termine.',
        })
        startStream()
      }
    }, 250)
    startStream()
    return () => {
      clearInterval(clock)
      finish('leave')
    }
  }, [demo, duration])

  const react = useCallback((kind: ReactionKind, freeText?: string) => reactImplRef.current(kind, freeText), [])
  const stop = useCallback(() => stopImplRef.current(), [])

  return { phase, timeLeft, segments, error, react, stop }
}
