import type { Bit } from './types'

export const BIT_TYPE_FALLBACK = 'ia'

export const BIT_LABEL_MAX_LENGTH = 80

interface VeineRule {
  type: string
  keywords: string[]
}

const VEINE_RULES: VeineRule[] = [
  { type: 'blague', keywords: ['blague', 'vanne', "c'est l'histoire", 'chute'] },
  { type: 'histoire', keywords: ['histoire', 'il etait une fois', 'un jour,', 'autrefois'] },
  {
    type: 'devinette',
    keywords: ['devinette', 'devine', "qu'est-ce qui", "qu'est-ce que", 'a deviner'],
  },
  {
    type: 'fausse-news',
    keywords: [
      'fausse news',
      'fausses news',
      'fake news',
      'fake-news',
      'flash info',
      'breaking news',
      'selon une etude',
      'les scientifiques ont decouvert',
      'on nous cache',
      'revelation',
    ],
  },
  {
    type: 'dialogue',
    keywords: ['dialogue', 'il repond', 'elle repond', 'repond-il', 'demande-t-il', 'dit-il :'],
  },
  {
    type: 'roast',
    keywords: ['roast', 'tu es tellement', 'tellement nul', 'meme pas drole', 'pitoyable'],
  },
  {
    type: 'mini-scene',
    keywords: [
      'mini-scene',
      'mini scene',
      'scene interactive',
      'imagine :',
      'imagine que',
      'scenario',
    ],
  },
  {
    type: 'stand-up',
    keywords: ['stand-up', 'standup', 'mesdames et messieurs', 'open mic', 'scene ouverte'],
  },
]

const COMBINING_MARKS = /[\u0300-\u036f]/g
const SMART_QUOTES = /[\u2019\u2018\u00b4`]/g

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(SMART_QUOTES, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

const NORMALIZED_RULES = VEINE_RULES.map((rule) => ({
  type: rule.type,
  keywords: rule.keywords.map(normalize),
}))

export function classifyBit(text: string): string {
  const normalized = normalize(text)
  if (normalized.length === 0) return BIT_TYPE_FALLBACK
  for (const rule of NORMALIZED_RULES) {
    if (rule.keywords.some((keyword) => normalized.includes(keyword))) return rule.type
  }
  return BIT_TYPE_FALLBACK
}

export function bitLabel(text: string): string {
  const firstLine = text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .find((line) => line.length > 0)
  if (!firstLine) return ''
  if (firstLine.length <= BIT_LABEL_MAX_LENGTH) return firstLine
  return `${firstLine.slice(0, BIT_LABEL_MAX_LENGTH - 1).trimEnd()}…`
}

export function bitFromSalve(text: string): Bit {
  return { type: classifyBit(text), label: bitLabel(text) }
}
