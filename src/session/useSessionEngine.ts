import { useCallback, useEffect, useRef, useState } from 'react'
import type { Settings } from '../settings/settings'
import { DemoEngine } from '../demo/demoEngine'
import { buildMessages, buildSystemBrief, reactionToUserMessage, type ChatMessage } from './brief'
import { classifyStreamError, streamChat, type StreamError } from './relay'
import { lastSession, loadSessions, newSessionId } from './storage'
import {
  REACTION_LABELS,
  SESSION_DURATION_SECONDS,
  demoDurationSeconds,
  type Bit,
  type ReactionKind,
} from './types'

export interface PendingSession {
  id: string
  dateISO: string
  bits: Bit[]
  reactions: string[]
}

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
    const history: ChatMessage[] = []
    let currentAssistant = ''
    let abortCtrl: AbortController | null = null
    let cancelledByUs = false
    let finished = false
    let finaleSent = false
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

    const finish = () => {
      if (finished) return
      finished = true
      cancelledByUs = true
      abortCtrl?.abort()
      setPhase('done')
      onFinishRef.current({
        id: newSessionId(),
        dateISO: new Date().toISOString(),
        bits: demoEngine ? demoEngine.bits() : [],
        reactions: [...reactions],
      })
    }

    const startStream = async () => {
      cancel()
      abortCtrl = new AbortController()
      const s = settingsRef.current
      const previousRating = lastSession(loadSessions())?.rating ?? null
      const brief = buildSystemBrief({
        timeRemainingSec: remaining(),
        previousRating,
        recentReactions: [],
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
      } catch (err) {
        if (cancelledByUs || finished) return
        setError(classifyStreamError(err))
      }
    }

    const cancel = () => {
      cancelledByUs = true
      abortCtrl?.abort()
    }

    const react = (kind: ReactionKind, freeText?: string) => {
      if (finished) return
      reactions.push(kind === 'reply' && freeText ? `✍️ ${freeText}` : REACTION_LABELS[kind])
      if (demoEngine) {
        appendSegment(demoEngine.react(kind, freeText))
        return
      }
      history.push({ role: 'assistant', content: currentAssistant })
      currentAssistant = ''
      history.push({ role: 'user', content: reactionToUserMessage(kind, freeText) })
      cancelledByUs = false
      startStream()
    }

    reactImplRef.current = react
    stopImplRef.current = finish

    if (demoEngine) {
      let queue = demoEngine.openerText()
      const reveal = setInterval(() => {
        if (finished || queue.length === 0) return
        appendDelta(queue.slice(0, 4))
        queue = queue.slice(4)
      }, 30)
      const clock = setInterval(() => {
        const left = remaining()
        setTimeLeft(left)
        if (!finaleSent && left <= Math.max(1, duration - 15)) {
          finaleSent = true
          appendSegment(demoEngine.finaleText())
        }
        if (left <= 0) finish()
      }, 250)
      return () => {
        clearInterval(reveal)
        clearInterval(clock)
        finish()
      }
    }

    const clock = setInterval(() => {
      const left = remaining()
      setTimeLeft(left)
      if (left <= 0) finish()
    }, 250)
    startStream()
    return () => {
      clearInterval(clock)
      finish()
    }
  }, [demo, duration])

  const react = useCallback((kind: ReactionKind, freeText?: string) => reactImplRef.current(kind, freeText), [])
  const stop = useCallback(() => stopImplRef.current(), [])

  return { phase, timeLeft, segments, error, react, stop }
}
