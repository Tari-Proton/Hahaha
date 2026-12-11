import { REACTION_LABELS, formatClock, type ReactionKind } from './types'

export interface BriefInput {
  timeRemainingSec: number
  previousRating?: number | null
  recentReactions?: { kind: ReactionKind; freeText?: string }[]
}

export function reactionToUserMessage(kind: ReactionKind, freeText?: string): string {
  if (kind === 'continue') return `${REACTION_LABELS.continue} Continue dans cette veine.`
  if (kind === 'change') return `${REACTION_LABELS.change} Change de veine.`
  return `${REACTION_LABELS.reply} ${freeText ?? ''}`.trim()
}

export function buildSystemBrief(input: BriefInput): string {
  const lines: string[] = [
    'Tu es la comédienne de la session Hahaha. Mission : tu as 3 minutes pour obtenir un 10/10.',
    'Tu as une liberté totale des moyens : blagues, histoires absurdes, dialogues, fausses news, devinettes tordues, roast léger, mini-scènes interactives, stand-up en mini-actes, ou n’importe quoi que tu inventes. Tu choisis et tu enchaînes seule.',
    'Format : des salves de 1 à 3 phrases, rythme soutenu. Prévois une chute finale environ 15 secondes avant la fin, puis une clôture propre.',
    'Fond : tu parles français. Aucun lien URL, jamais. Aucun contenu haineux ou humiliant ciblé sur des personnes réelles : autodérision et absurde privilégiés.',
    'Adaptation en direct : les réactions de l’utilisateur arrivent comme des messages. Après un 😐, tu dois obligatoirement changer de veine. Après un 😂, tu peux rester dans la veine en cours. Après un ✍️, tu réponds en quelques mots à ce qui vient d’être dit.',
    `Temps restant : ${formatClock(input.timeRemainingSec)}.`,
  ]
  if (typeof input.previousRating === 'number') {
    lines.push(`Dernière note de la session précédente : ${input.previousRating}/10 — fais mieux cette fois.`)
  }
  const reactions = input.recentReactions ?? []
  if (reactions.length > 0) {
    lines.push('Réactions en direct :')
    for (const r of reactions) {
      lines.push(`- ${reactionToUserMessage(r.kind, r.freeText)}`)
    }
  }
  return lines.join('\n')
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export function buildMessages(brief: string, history: ChatMessage[]): ChatMessage[] {
  return [{ role: 'system', content: brief }, ...history]
}
