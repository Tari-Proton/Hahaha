import { DEMO_CATALOG, type DemoScript, type DemoVeine } from './catalog'
import type { Bit, ReactionKind } from '../session/types'

export class DemoEngine {
  private catalog: DemoScript[]
  private current: DemoScript
  private used: DemoScript[] = []
  private rng: () => number

  constructor(catalog: DemoScript[] = DEMO_CATALOG, rng: () => number = Math.random) {
    if (catalog.length === 0) throw new Error('catalogue démo vide')
    this.catalog = catalog
    this.rng = rng
    this.current = this.pick(catalog, null)
    this.used = [this.current]
  }

  private pick(pool: DemoScript[], notVeine: DemoVeine | null): DemoScript {
    const filtered = notVeine === null ? pool : pool.filter((s) => s.veine !== notVeine)
    const choices = filtered.length > 0 ? filtered : pool
    return choices[Math.floor(this.rng() * choices.length)]
  }

  get veine(): DemoVeine {
    return this.current.veine
  }

  get currentScript(): DemoScript {
    return this.current
  }

  openerText(): string {
    return this.current.opener
  }

  react(kind: ReactionKind, freeText?: string): string {
    if (kind === 'continue') {
      return this.current.onContinue
    }
    if (kind === 'change') {
      this.current = this.pick(this.catalog, this.current.veine)
      if (!this.used.includes(this.current)) this.used.push(this.current)
      return `${this.current.onChange}\n\n${this.current.opener}`
    }
    return this.current.onReply(freeText ?? '')
  }

  finaleText(): string {
    return this.current.finale
  }

  bits(): Bit[] {
    return this.used.map((s) => ({ type: s.veine, label: s.label }))
  }
}
