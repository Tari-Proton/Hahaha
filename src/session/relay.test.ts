import { describe, expect, it } from 'vitest'
import { HttpError, chatCompletionsUrl, classifyStreamError, normalizeRelayUrl } from './relay'

describe('normalisation de l’URL relay', () => {
  it('retire les slashes finaux et les espaces', () => {
    expect(normalizeRelayUrl('https://relay.exemple.dev/')).toBe('https://relay.exemple.dev')
    expect(normalizeRelayUrl('https://relay.exemple.dev///')).toBe('https://relay.exemple.dev')
    expect(normalizeRelayUrl('  https://relay.exemple.dev/  ')).toBe('https://relay.exemple.dev')
  })

  it('construit l’URL chat/completions sans slash final dans le relay', () => {
    expect(chatCompletionsUrl('https://relay.exemple.dev/')).toBe(
      'https://relay.exemple.dev/v1/chat/completions',
    )
    expect(chatCompletionsUrl('https://relay.exemple.dev')).toBe(
      'https://relay.exemple.dev/v1/chat/completions',
    )
  })
})

describe('classification des erreurs', () => {
  it('401/403 = erreur d’authentification', () => {
    expect(classifyStreamError(new HttpError(401)).kind).toBe('auth')
    expect(classifyStreamError(new HttpError(403)).kind).toBe('auth')
  })

  it('autres statuts HTTP = IA indisponible', () => {
    expect(classifyStreamError(new HttpError(500)).kind).toBe('unavailable')
    expect(classifyStreamError(new HttpError(429)).kind).toBe('unavailable')
  })

  it('TypeError = réseau, AbortError = timeout', () => {
    expect(classifyStreamError(new TypeError('fetch failed')).kind).toBe('network')
    expect(classifyStreamError(new DOMException('aborted', 'AbortError')).kind).toBe('timeout')
  })
})
