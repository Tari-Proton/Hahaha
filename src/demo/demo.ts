import type { Settings } from '../settings/settings'

export interface DemoContent {
  id: string
  type: 'blague' | 'histoire'
  label: string
  texte: string
}

export const DEMO_CONTENTS: DemoContent[] = [
  {
    id: 'demo-blague-1',
    type: 'blague',
    label: 'Exemple 1 — blague',
    texte:
      'Pourquoi les plongeurs plongent-ils toujours en arrière et jamais en avant ? Parce que sinon ils tombent dans le bateau.',
  },
  {
    id: 'demo-histoire-1',
    type: 'histoire',
    label: 'Exemple 2 — mini-histoire absurde',
    texte:
      'Il était une fois un grille-pain qui rêvait d\u2019être une fusée. Chaque matin, il se préparait, chauffait ses rêves… et finissait toujours par sauter dans la fente.',
  },
]

export function isDemoMode(settings: Settings): boolean {
  if (import.meta.env.VITE_FORCE_DEMO === 'true') return true
  return settings.demoMode
}
