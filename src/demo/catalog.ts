export type DemoVeine = 'blague' | 'histoire' | 'fausse-news' | 'devinette' | 'mini-scene'

export interface DemoScript {
  id: string
  veine: DemoVeine
  label: string
  opener: string
  onContinue: string
  onChange: string
  onReply: (text: string) => string
  finale: string
}

export const DEMO_CATALOG: DemoScript[] = [
  {
    id: 'blague-plongeur',
    veine: 'blague',
    label: 'Blague — le plongeur',
    opener:
      'Pourquoi les plongeurs plongent-ils toujours en arrière et jamais en avant ? Parce que sinon, ils tombent dans le bateau.',
    onContinue:
      'Tu vois, c’est pareil avec mes ex : dès qu’ils avançaient, je tombais. Le bateau, lui, est resté.',
    onChange:
      'OK, changement de décor. Nouvelle veine : les fausses news.',
    onReply: (t) => `Tu viens de dire « ${t} ». Franchement, entre nous, c’est exactement ce que je pensais.`,
    finale: 'Bon, il était temps d’atterrir : dernière ligne droite avant la note. Merci d’avoir ri !',
  },
  {
    id: 'blague-escargot',
    veine: 'blague',
    label: 'Blague — l’escargot',
    opener:
      'Un escargot entre dans un bar. Le barman dit : « On ne sert pas les escargots ici. » L’escargot répond : « Pourquoi, j’ai de la monnaie sur moi. »',
    onContinue:
      'Le lendemain, même bar, même escargot — il avait ramené toute sa famille. Le barman a fait faillite en une semaine.',
    onChange: 'Changement de veine, on passe aux histoires absurdes.',
    onReply: (t) => `« ${t} »… note pour plus tard : ne jamais le dire à un escargot, ils prennent tout au pied de la coquille.`,
    finale: 'Et voilà, le bar ferme, l’escargot aussi. C’est l’heure de la note !',
  },
  {
    id: 'histoire-grille-pain',
    veine: 'histoire',
    label: 'Histoire absurde — le grille-pain fusée',
    opener:
      'Il était une fois un grille-pain qui rêvait d’être une fusée. Chaque matin, il chauffait ses rêves… et finissait toujours par sauter dans la fente.',
    onContinue:
      'Un jour, il a inventé le grille-pain à deux vitesses : mode tartine, mode décollage. Le chat a adoré.',
    onChange: 'On change de veine : direction les devinettes tordues.',
    onReply: (t) => `Tu as dit « ${t} ». Le grille-pain, lui, aurait répondu la même chose, mais avec plus de croustillant.`,
    finale: 'Le grille-pain a fini par décoller… dans nos cœurs. Session terminée, à toi de noter !',
  },
  {
    id: 'histoire- refrigerateur',
    veine: 'histoire',
    label: 'Histoire absurde — le réfrigérateur philosophe',
    opener:
      'Dans mon réfrigérateur vit un yaourt qui se prend pour un philosophe. Tous les soirs il me demande : « Suis-je encore périmé, donc suis-je ? »',
    onContinue:
      'Je lui réponds toujours la même chose : tu es ce que tu manges. Lui, il mange du lait. Moi, je mange ses réponses.',
    onChange: 'Changement de veine : mini-scène interactive cette fois.',
    onReply: (t) => `« ${t} » — le yaourt note ça dans son petit carnet de lait caillé. C’est noté.`,
    finale: 'Le yaourt médite encore. Toi, tu peux arrêter de méditer et mettre la note !',
  },
  {
    id: 'fausse-news-velo',
    veine: 'fausse-news',
    label: 'Fausse news — le vélo qui freine tout seul',
    opener:
      'FLASH SPÉCIAL : à Ville-sur-Mer, un vélo refuserait de descendre la grande côte « parce que ça fait peur au dérailleur ». Les témoins parlent d’un frein « anxieux ».',
    onContinue:
      'Le maire a annoncé l’ouverture d’une piste cyclable de soutien psychologique. Le vélo n’a pas souhaité réagir.',
    onChange: 'Changement de veine : on passe aux blagues.',
    onReply: (t) => `Notre rédaction a reçu votre message « ${t} » et le transmet au dérailleur, qui reste sous le choc.`,
    finale: 'Fin de ce bulletin spécial. Le vélo va bien, merci. Note la session !',
  },
  {
    id: 'fausse-news-lune',
    veine: 'fausse-news',
    label: 'Fausse news — la lune en promotion',
    opener:
      'EXCLUSIF : la Lune serait en « 2 achetées, 1 offerte » ce week-end. Les marées, furieuses, crient au scandale dans les ports.',
    onContinue:
      'Notre envoyé spécial sur la plage confirme : les vagues réclament une ristourne rétroactive depuis 4 milliards d’années.',
    onChange: 'Changement de veine, direction les histoires absurdes.',
    onReply: (t) => `Vous écrivez « ${t} » ? La Lune a entendu. Elle négocie.`,
    finale: 'La Lune reste finalement à -30 %. Il est temps de noter cette session !',
  },
  {
    id: 'devinette-ombre',
    veine: 'devinette',
    label: 'Devinette — l’ombre fidèle',
    opener:
      'Je te suis partout, je disparais quand il fait nuit, et plus tu cours, plus je me rapproche. Qui suis-je ?',
    onContinue: 'Indice : même le soleil ne peut pas m’effacer.',
    onChange: 'Changement de veine : fausse news maintenant.',
    onReply: (t) => `Ta réponse « ${t} » est presque aussi tordue que la bonne. Presque.`,
    finale: 'C’était ton ombre, évidemment. Dernière devinette de la session : combien tu mets ?',
  },
  {
    id: 'devinette-cafetiere',
    veine: 'devinette',
    label: 'Devinette — la cafetière capricieuse',
    opener:
      'Je suis pleine le matin, vide le soir, et je gargouille quand je suis contente. Qui suis-je ?',
    onContinue: 'Indice : sans moi, le lundi n’existerait pas.',
    onChange: 'Changement de veine, on passe aux mini-scènes.',
    onReply: (t) => `« ${t} »… la cafetière a entendu, elle chauffe de colère.`,
    finale: 'C’était la cafetière. Elle bout encore. À toi de jouer, la note !',
  },
  {
    id: 'mini-scene-ascenseur',
    veine: 'mini-scene',
    label: 'Mini-scène — l’ascenseur coincé',
    opener:
      'Scène : deux voisins dans un ascenseur bloqué entre le 3e et le 4e. « Vous montez ou vous descendez ? » — « Je ne sais plus, et toi ? »',
    onContinue:
      'Trois heures plus tard, ils ont fondé une association de soutien aux ascenseurs coincés. Le président : l’ascenseur.',
    onChange: 'Changement de veine : devinette tordue.',
    onReply: (t) => `Tu as dit « ${t} » — les deux voisins ont applaudi depuis leur étage.`,
    finale: 'L’ascenseur a été libéré, les voisins sont restés amis. Session terminée : ta note ?',
  },
  {
    id: 'mini-scene-marche',
    veine: 'mini-scene',
    label: 'Mini-scène — le marché aux puces',
    opener:
      'Scène : au marché aux puces, un monsieur vend « une boîte mystère contenant le secret de l’univers ». Prix : trois euros et une blague.',
    onContinue:
      'Je lui ai acheté la boîte. Dedans : une autre boîte. « C’est la boîte gigogne, disait l’étiquette. La vraie réponse est dans la prochaine. »',
    onChange: 'Changement de veine, on repasse aux histoires absurdes.',
    onReply: (t) => `Ta blague « ${t} » a fait rire le vendeur. Il t’offre la boîte suivante.`,
    finale: 'La boîte ultime disait : « merci d’avoir ri ». C’est l’heure de la note !',
  },
  {
    id: 'blague-ordinateur',
    veine: 'blague',
    label: 'Blague — l’ordinateur ronchon',
    opener:
      'Mon ordinateur m’a dit ce matin : « On se sépare. » J’ai répondu : « Tu ne peux pas, tu n’as pas de feelings. » Il a planté.',
    onContinue: 'Depuis, il me fait la tête à chaque démarrage. Un vrai drama queen en aluminium.',
    onChange: 'Changement de veine : fausse news.',
    onReply: (t) => `« ${t} »… l’ordinateur a entendu et il a clignoté, gêné.`,
    finale: 'L’ordinateur a fini par rire — enfin, par ventilateur. Note la session !',
  },
]
