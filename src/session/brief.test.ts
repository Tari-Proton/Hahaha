import { describe, expect, it } from 'vitest'
import { buildSystemBrief, reactionToUserMessage } from './brief'

describe('brief comédien', () => {
  it('contient la mission 10/10 en 3 minutes et les règles de fond', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 180 })
    expect(brief).toContain('10/10')
    expect(brief).toContain('3 minutes')
    expect(brief).toContain('1 à 3 phrases')
    expect(brief).toContain('15 secondes')
    expect(brief).toContain('français')
    expect(brief).toContain('Aucun lien URL')
    expect(brief).toContain('personnes réelles')
    expect(brief).toContain('😐')
    expect(brief).toContain('3:00')
  })

  it('injecte la note de la session précédente quand elle existe', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 95, previousRating: 4 })
    expect(brief).toContain('Dernière note de la session précédente : 4/10')
    expect(brief).toContain('1:35')
  })

  it('n’injecte aucune note précédente quand elle n’existe pas', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 180, previousRating: null })
    expect(brief).not.toContain('Dernière note')
  })

  it('formate le temps restant et liste les réactions en direct', () => {
    const brief = buildSystemBrief({
      timeRemainingSec: 42,
      recentReactions: [
        { kind: 'continue' },
        { kind: 'change' },
        { kind: 'reply', freeText: 'encore !' },
      ],
    })
    expect(brief).toContain('0:42')
    expect(brief).toContain('😂 Continue dans cette veine.')
    expect(brief).toContain('😐 Change de veine.')
    expect(brief).toContain('✍️ encore !')
  })

  it('traduit chaque réaction en message utilisateur', () => {
    expect(reactionToUserMessage('continue')).toContain('😂')
    expect(reactionToUserMessage('change')).toContain('😐')
    expect(reactionToUserMessage('reply', 'top')).toBe('✍️ top')
  })
})
