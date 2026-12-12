import { describe, expect, it } from 'vitest'
import { BIT_LABEL_MAX_LENGTH, BIT_TYPE_FALLBACK, bitFromSalve, bitLabel, classifyBit } from './veines'

describe('classifyBit — heuristique locale déterministe', () => {
  it('reconnaît chaque veine du périmètre (aucun appel IA)', () => {
    expect(classifyBit('Blague : pourquoi le plongeur… ?')).toBe('blague')
    expect(classifyBit("C'est l'histoire d'un grille-pain tombé amoureux.")).toBe('blague')
    expect(classifyBit('Il était une fois un vélo qui rêvait d’être une moto.')).toBe('histoire')
    expect(classifyBit('Devinette : qu’est-ce qui est jaune et qui attend ?')).toBe('devinette')
    expect(classifyBit('Flash info : les scientifiques ont découvert que…')).toBe('fausse-news')
    expect(classifyBit('— Tu viens ? — Non. Dialogue de sourds.')).toBe('dialogue')
    expect(classifyBit('Roast : tu es tellement lent qu’un escargot t’a doublé.')).toBe('roast')
    expect(classifyBit('Imagine : tu entres dans une pièce remplie de…')).toBe('mini-scene')
    expect(classifyBit('Mesdames et messieurs, ce soir je vais vous parler de…')).toBe('stand-up')
  })

  it('est insensible à la casse et aux accents', () => {
    expect(classifyBit('DEVINE : QU’EST-CE QUI COURS SANS JAMBES ?')).toBe('devinette')
    expect(classifyBit('Mini-Scène interactive')).toBe('mini-scene')
    expect(classifyBit('FAUSSE NEWS')).toBe('fausse-news')
  })

  it('replie sur « ia » quand aucun mot-clé ne matche', () => {
    expect(classifyBit('Un texte quelconque sans aucun indicateur.')).toBe(BIT_TYPE_FALLBACK)
    expect(classifyBit('')).toBe(BIT_TYPE_FALLBACK)
    expect(classifyBit('   \n  ')).toBe(BIT_TYPE_FALLBACK)
  })

  it('est déterministe : même entrée, même type', () => {
    const text = 'Une histoire absurde sur un réfrigérateur.'
    expect(classifyBit(text)).toBe(classifyBit(text))
  })
})

describe('bitLabel — première ligne nettoyée, tronquée à ~80 caractères', () => {
  it('prend la première ligne non vide et nettoie les espaces', () => {
    expect(bitLabel('  Première   ligne \n\nDeuxième ligne')).toBe('Première ligne')
  })

  it('tronque au-delà de 80 caractères avec une ellipse', () => {
    const long = 'x'.repeat(120)
    const label = bitLabel(long)
    expect(label.length).toBeLessThanOrEqual(BIT_LABEL_MAX_LENGTH)
    expect(label.endsWith('…')).toBe(true)
  })

  it('garde telle quelle une première ligne de moins de 80 caractères', () => {
    const line = 'Il était une fois…'
    expect(bitLabel(line)).toBe(line)
  })

  it('texte vide = label vide', () => {
    expect(bitLabel('')).toBe('')
    expect(bitLabel('\n  \n')).toBe('')
  })
})

describe('bitFromSalve', () => {
  it('produit { type, label } cohérent', () => {
    const bit = bitFromSalve('Devinette : qu’est-ce qui monte et ne descend jamais ?\nRéponse plus tard.')
    expect(bit.type).toBe('devinette')
    expect(bit.label).toBe('Devinette : qu’est-ce qui monte et ne descend jamais ?')
  })
})
