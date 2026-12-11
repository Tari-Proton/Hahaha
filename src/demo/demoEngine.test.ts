import { describe, expect, it } from 'vitest'
import { DEMO_CATALOG } from './catalog'
import { DemoEngine } from './demoEngine'

describe('catalogue démo', () => {
  it('contient au moins 10 contenus couvrant plusieurs veines', () => {
    expect(DEMO_CATALOG.length).toBeGreaterThanOrEqual(10)
    const veines = new Set(DEMO_CATALOG.map((c) => c.veine))
    expect(veines.size).toBeGreaterThanOrEqual(5)
    expect(veines).toContain('blague')
    expect(veines).toContain('histoire')
    expect(veines).toContain('fausse-news')
    expect(veines).toContain('devinette')
    expect(veines).toContain('mini-scene')
  })

  it('chaque contenu est scripté pour les trois réactions', () => {
    for (const c of DEMO_CATALOG) {
      expect(c.opener.length).toBeGreaterThan(10)
      expect(c.onContinue.length).toBeGreaterThan(10)
      expect(c.onChange.length).toBeGreaterThan(5)
      expect(c.onReply('test').length).toBeGreaterThan(10)
      expect(c.finale.length).toBeGreaterThan(10)
    }
  })
})

describe('moteur démo', () => {
  it('😂 continue la veine en cours', () => {
    const engine = new DemoEngine(DEMO_CATALOG, () => 0)
    const veine = engine.veine
    const texte = engine.react('continue')
    expect(engine.veine).toBe(veine)
    expect(texte).toBe(engine.currentScript.onContinue)
  })

  it('😐 change de veine', () => {
    const engine = new DemoEngine(DEMO_CATALOG, () => 0)
    const avant = engine.veine
    const texte = engine.react('change')
    expect(engine.veine).not.toBe(avant)
    expect(texte).toContain(engine.currentScript.onChange)
    expect(texte).toContain(engine.currentScript.opener)
  })

  it('✍️ répond en intégrant quelques mots de l’utilisateur', () => {
    const engine = new DemoEngine(DEMO_CATALOG, () => 0)
    const texte = engine.react('reply', 'c’est nul')
    expect(texte).toContain('c’est nul')
  })

  it('expose les bits joués et une chute finale', () => {
    const engine = new DemoEngine(DEMO_CATALOG, () => 0)
    engine.react('change')
    const bits = engine.bits()
    expect(bits.length).toBe(2)
    expect(bits.every((b) => b.type && b.label)).toBe(true)
    expect(engine.finaleText().length).toBeGreaterThan(10)
  })
})
