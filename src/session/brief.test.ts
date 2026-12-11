import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE, type HumorProfile } from '../profile/profile'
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

describe('section profil d’humour dans le brief', () => {
  const profil: HumorProfile = {
    tone: 'adore : blague, histoire',
    themes: ['blague', 'histoire'],
    styles: ['devinette'],
    absurdity: 8,
    manualOverrides: [],
  }

  it('est absente quand aucun profil n’est fourni ou quand il est vide', () => {
    expect(buildSystemBrief({ timeRemainingSec: 180 })).not.toContain('Profil d’humour')
    expect(buildSystemBrief({ timeRemainingSec: 180, profile: DEFAULT_PROFILE })).not.toContain(
      'Profil d’humour',
    )
  })

  it('affiche ton, thèmes, styles et absurdité quand le profil n’est pas vide', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 180, profile: profil })
    expect(brief).toContain('Profil d’humour de l’utilisateur :')
    expect(brief).toContain('- Ton : adore : blague, histoire')
    expect(brief).toContain('- Thèmes : blague, histoire')
    expect(brief).toContain('- Styles qui font rire : devinette')
    expect(brief).toContain('- Niveau d’absurdité : 8/10')
  })

  it('signale les champs manuels comme des volontés explicites prioritaires', () => {
    const brief = buildSystemBrief({
      timeRemainingSec: 180,
      profile: { ...profil, manualOverrides: ['tone', 'absurdity'] },
    })
    expect(brief).toContain('volontés explicites')
    expect(brief).toContain('tone, absurdity')
    expect(brief).toContain('prioritaires')
  })

  it('n’affiche pas la consigne manuelle quand aucun champ n’est manuel', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 180, profile: profil })
    expect(brief).not.toContain('volontés explicites')
  })
})

describe('anti-répétition dans le brief', () => {
  it('injecte les labels des bits déjà servis avec la consigne exacte', () => {
    const brief = buildSystemBrief({
      timeRemainingSec: 180,
      recentBitLabels: ['Blague — le plongeur', 'Histoire absurde — le grille-pain fusé'],
    })
    expect(brief).toContain('Bits déjà servis — ne jamais re-servir ni en paraphraser un :')
    expect(brief).toContain('- Blague — le plongeur')
    expect(brief).toContain('- Histoire absurde — le grille-pain fusé')
  })

  it('plafonne à 20 labels', () => {
    const labels = Array.from({ length: 25 }, (_, i) => `bit-${i}`)
    const brief = buildSystemBrief({ timeRemainingSec: 180, recentBitLabels: labels })
    expect(brief).toContain('- bit-19')
    expect(brief).not.toContain('bit-20')
  })

  it('n’injecte rien sans labels', () => {
    const brief = buildSystemBrief({ timeRemainingSec: 180 })
    expect(brief).not.toContain('Bits déjà servis')
  })
})
