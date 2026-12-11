import { describe, expect, it } from 'vitest'
import { extractDeltaContent, parseSSEBuffer } from './sse'

describe('parsing SSE sur un faux flux', () => {
  it('extrait les contenus delta d’un flux SSE complet', () => {
    const flux = [
      'data: {"choices":[{"delta":{"content":"Bonjour"}}]}',
      '',
      'data: {"choices":[{"delta":{"content":" le monde"}}]}',
      '',
      'data: {"choices":[{"delta":{"content":"\\nà bientôt"}}]}',
      '',
      'data: [DONE]',
      '',
    ].join('\n')
    const { dataLines, rest } = parseSSEBuffer(flux)
    expect(rest).toBe('')
    const texte = dataLines.map(extractDeltaContent).join('')
    expect(texte).toBe('Bonjour le monde\nà bientôt')
  })

  it('garde le reste non terminé dans le buffer entre deux lectures', () => {
    const partiel = parseSSEBuffer('data: {"choices":[{"delta":{"content":"ab')
    expect(partiel.dataLines).toEqual([])
    expect(partiel.rest).toBe('data: {"choices":[{"delta":{"content":"ab')
    const suite = parseSSEBuffer(partiel.rest + 'c"}}]}\n\n')
    expect(suite.dataLines).toEqual(['{"choices":[{"delta":{"content":"abc"}}]}'])
    expect(extractDeltaContent(suite.dataLines[0])).toBe('abc')
  })

  it('ignore [DONE] et le JSON invalide sans lever d’erreur', () => {
    expect(extractDeltaContent('[DONE]')).toBe('')
    expect(extractDeltaContent('pas du json')).toBe('')
    expect(extractDeltaContent('{"choices":[]}')).toBe('')
  })

  it('gère les fins de ligne CRLF', () => {
    const { dataLines } = parseSSEBuffer('data: {"x":1}\r\ndata: [DONE]\r\n\r\n')
    expect(dataLines).toEqual(['{"x":1}', '[DONE]'])
  })
})
