import type { ChatMessage } from './brief'
import { extractDeltaContent, parseSSEBuffer } from './sse'

export function normalizeRelayUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function chatCompletionsUrl(relayUrl: string): string {
  return `${normalizeRelayUrl(relayUrl)}/v1/chat/completions`
}

export type StreamErrorKind = 'timeout' | 'network' | 'auth' | 'unavailable' | 'cancelled' | 'unknown'

export interface StreamError {
  kind: StreamErrorKind
  status?: number
  message: string
}

export class HttpError extends Error {
  status: number
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.status = status
  }
}

export function classifyStreamError(err: unknown): StreamError {
  if (err instanceof HttpError) {
    if (err.status === 401 || err.status === 403) {
      return { kind: 'auth', status: err.status, message: `Clé API refusée (HTTP ${err.status})` }
    }
    return { kind: 'unavailable', status: err.status, message: `IA indisponible (HTTP ${err.status})` }
  }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return { kind: 'timeout', message: 'Délai dépassé, aucune réponse du serveur' }
  }
  if (err instanceof TypeError) {
    return { kind: 'network', message: 'Réseau indisponible ou relay injoignable' }
  }
  return { kind: 'unknown', message: 'Erreur inconnue pendant la session' }
}

export function describeStreamError(err: StreamError): string {
  switch (err.kind) {
    case 'timeout':
      return 'Temps de réponse dépassé.'
    case 'network':
      return 'Connexion réseau coupée.'
    case 'auth':
      return 'Clé API invalide ou non autorisée (401/403) — vérifie-la dans les Paramètres.'
    case 'unavailable':
      return `Le service IA est indisponible (HTTP ${err.status ?? '??'}).`
    case 'cancelled':
      return 'Session interrompue.'
    default:
      return 'Une erreur inattendue est survenue.'
  }
}

export interface StreamChatOptions {
  relayUrl: string
  apiKey: string
  model: string
  messages: ChatMessage[]
  onDelta: (text: string) => void
  timeoutMs?: number
  signal?: AbortSignal
}

const DEFAULT_TIMEOUT_MS = 45_000

export async function streamChat(options: StreamChatOptions): Promise<void> {
  const { relayUrl, apiKey, model, messages, onDelta, signal } = options
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const ctrl = new AbortController()
  const onExternalAbort = () => ctrl.abort(signal?.reason)
  if (signal) {
    if (signal.aborted) ctrl.abort(signal.reason)
    else signal.addEventListener('abort', onExternalAbort, { once: true })
  }
  let timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'AbortError')), timeoutMs)
  const resetTimer = () => {
    clearTimeout(timer)
    timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'AbortError')), timeoutMs)
  }
  try {
    const res = await fetch(chatCompletionsUrl(relayUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, stream: true }),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new HttpError(res.status)
    if (!res.body) throw new TypeError('empty body')
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      resetTimer()
      buffer += decoder.decode(value, { stream: true })
      const { dataLines, rest } = parseSSEBuffer(buffer)
      buffer = rest
      for (const data of dataLines) {
        const delta = extractDeltaContent(data)
        if (delta) onDelta(delta)
      }
    }
  } finally {
    clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onExternalAbort)
  }
}

export interface ProbeResult {
  ok: boolean
  detail: string
}

const PROBE_TIMEOUT_MS = 10_000

export async function probeRelay(relayUrl: string, apiKey: string, model: string): Promise<ProbeResult> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'AbortError')), PROBE_TIMEOUT_MS)
  try {
    const res = await fetch(chatCompletionsUrl(relayUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 1,
        stream: false,
      }),
      signal: ctrl.signal,
    })
    if (res.ok) return { ok: true, detail: `Connexion OK (HTTP ${res.status})` }
    const err = classifyStreamError(new HttpError(res.status))
    return { ok: false, detail: `${err.message} (HTTP ${res.status})` }
  } catch (err) {
    const classified = classifyStreamError(err)
    return { ok: false, detail: classified.message }
  } finally {
    clearTimeout(timer)
  }
}
