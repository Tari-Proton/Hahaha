# Hahaha — Daily Dose of Laugh : dossier de cadrage V0.1

Statut : cadrage acté le 11/12/2026. Le PO a délégué les arbitrages à Vibe (objectif : des sessions qui méritent des 10/10).
Référentiel de travail : méthode produit/développement Vibe Work (GitHub = technique, Vibe Work = produit, PO = unique décideur, GO PO obligatoire avant tout merge).

## 1. Concept

L'app met l'IA au défi, une fois par jour : 3 minutes chrono pour faire rire, par tous les moyens qui tiennent dans l'app. Aucun contenu externe, aucun lien sortant, tout se joue dans l'écran de session. À la fin : une note sur 10. Chaque note nourrit un profil d'humour qui personnalise les sessions suivantes. Objectif affiché : viser le 10/10, chaque session, en s'améliorant au fil des notes.

Usage 100 % mobile : PWA installable sur l'écran d'accueil du téléphone, ouverte en un tap. Développement 100 % mobile : sessions Vibe Code (web mobile), aucun VS Code, aucune exécution locale sur un poste.

## 2. Décisions actées (délégation PO du 11/12/2026)

| # | Décision | Choix acté |
|---|---|---|
| A1 | Architecture | PWA statique déployée sur GitHub Pages + micro-relay CORS (Cloudflare Worker, pass-through sans stockage). Clé Mistral saisie dans l'app, stockée uniquement dans le téléphone. |
| A2 | Rôle de l'IA | Comédienne libre : brief system riche, formats improvisés, adaptation en direct aux réactions. |
| A3 | Profil d'humour | Inclus en V0.1 : auto-alimenté par les notes et réactions, consultable et éditable. |
| A4 | Daily | Streak + historique + note moyenne en V0.1. |
| A5 | Notation | Une note /10 en fin de session. Tags « ce qui a marché » en V0.2. |

Contrainte PO additionnelle : l'app doit être facile à retrouver et à ouvrir (icône écran d'accueil, URL stable).

📌 Fait technique déterminant (vérifié le 11/12/2026) : l'API Mistral refuse les appels depuis un navigateur, aucun en-tête CORS n'est renvoyé et la preflight OPTIONS est refusée. Une PWA 100 % statique appelant api.mistral.ai directement est donc impossible. Le relay same-origin est obligatoire, pas une option. Le relay est un pur pass-through : il ne stocke aucune clé, ne journalise rien, et n'accepte que l'origine du site Pages.

## 3. Architecture

```mermaid
flowchart LR
    P["Téléphone — PWA installée"] --> G["GitHub Pages — build statique"]
    P -->|"POST chat/completions, clé en header, SSE streamé"| R["Cloudflare Worker — relay CORS pass-through"]
    R -->|"même requête + clé"| M["api.mistral.ai"]
    P --> L["localStorage — profil, sessions, streak, settings"]
```

- Stack : React + TypeScript strict + Vite + Tailwind CSS. PWA : manifest + service worker (shell offline). Aucun backend d'application.
- Données : 100 % locales au téléphone (localStorage). Aucune donnée personnelle ne quitte le téléphone autrement que les prompts vers l'API Mistral.
- CI GitHub Actions = le seul poste machine du projet (aucun run local n'existe) :
  - PR : typecheck + vitest + build + e2e Playwright (chromium installé par la CI, mode démo, zéro appel réseau).
  - push main : même batterie + déploiement GitHub Pages + déploiement du Worker (uniquement si la variable de repo DEPLOY_WORKER=true).
- Sécurité : aucun secret dans le repo. La clé vit dans le localStorage du téléphone, jamais journalisée. Le Worker restreint Access-Control-Allow-Origin à l'URL Pages et ne stocke rien.

Déroulé d'une session :

```mermaid
stateDiagram-v2
    [*] --> Accueil
    Accueil --> Session : LANCER
    Session --> Notation : chrono écoulé ou clôture IA
    Session --> Notation : arrêt volontaire
    Notation --> Accueil : note validée
```

## 4. Spécifications fonctionnelles

Écrans mobile-first, pouce-friendly, gros boutons, une couleur signature joyeuse, aucune fioriture.

1. Accueil : « Ma dose du jour », bouton géant LANCER, streak du jour, note moyenne, aperçu de la dernière session. Streak = jours consécutifs avec au moins une session notée.
2. Session : plein écran, chrono 3:00 dégressif visible en permanence, contenus IA streamés au fil de l'eau (salves courtes, punchlines détachées), boutons de réaction persistants en bas : 😂 (continue dans cette veine), 😐 (change de veine), ✍️ (répondre en quelques mots). Toute réaction est envoyée à l'IA et oriente la suite. Aucun lien externe affiché ni cliquable. Bouton discret « j'arrête » qui mène aussi à la notation.
3. Notation : écran « Alors ? » : note de 0 à 10 en un geste (gros boutons ou slider), validation en un tap, retour accueil avec streak mis à jour.
4. Historique : sessions passées (date, note, types de bits), moyenne, mini-stats.
5. Profil : humour de l'utilisateur tel que l'app le comprend (ton, thèmes, styles, niveau d'absurdité), éditable à la main.
6. Paramètres : clé Mistral (saisie masquée), modèle (défaut mistral-large-latest), URL du relay, mode démo on/off, test de connexion.

Mode démo : session complète à partir de contenus pré-écrits (au moins 10 au Lot 1, scriptés pour réagir aux boutons), zéro appel réseau. Il sert à la CI, à la recette et à la découverte de l'app sans clé.

Gestion d'erreur honnête : timeout, réseau coupé, IA indisponible → message clair + proposition de basculer la session en démo. Jamais d'écran mort.

## 5. Règles IA (brief comédien)

Le brief system est le cœur du produit. Contenu imposé :

- Mission : « Tu as 3 minutes pour obtenir un 10/10. » L'app fournit au brief : profil d'humour, notes des sessions récentes, liste des bits/punchlines déjà servis (anti-répétition), temps restant, réactions en direct.
- Liberté des moyens : blagues, histoires absurdes, dialogues, fausses news, devinettes tordues, roast léger, mini-scènes interactives, stand-up en mini-actes, et tout ce que l'IA invente. Elle choisit et enchaîne seule.
- Format : salves de 1 à 3 phrases, rythme soutenu, une chute finale ~15 s avant la fin, clôture propre.
- Fond : français (paramétrable), aucun lien URL, aucun contenu haineux ou humiliant ciblé sur des personnes réelles, autodérision et absurde privilégiés, jamais re-servir un bit déjà noté.
- Adaptation en direct : les réactions 😂/😐 et les réponses libres sont injectées dans le contexte ; obligation de changer de veine après un 😐.
- Boucle d'amélioration : la note de la session précédente est transmise à la session suivante (« dernière note : 4/10, fais mieux »).

## 6. Modèle de données local (localStorage)

- settings : { apiKey, model, relayUrl, demoMode, language }
- profile : { tone, themes[], styles[], absurdity, manualOverrides }
- sessions[] : { id, dateISO, rating, bits[{type, label}], reactions[] }
- Dérivés calculés : streak, moyenne, punchlines récentes (extraites des sessions pour l'anti-répétition).

## 7. Plan d'implémentation

| Lot | Contenu | Recette |
|---|---|---|
| 0 | Socle : scaffold React/TS/PWA, écrans navigables vides, Paramètres fonctionnel, mode démo (noyau), CI complète, déploiements Pages + Worker | LIGHT |
| 1 | Moteur de session : chrono, streaming via relay, brief comédien, réactions, notation /10, catalogue démo complet | FULL |
| 2 | Accueil complet : streak, moyenne, historique | LIGHT |
| 3 | Profil d'humour : mise à jour auto, écran Profil, injection dans le brief, anti-répétition | FULL |
| 4 | Polish : icônes, offline shell, perfs mobile, audit de conformité V0.1 | FULL |

Un lot = une session Vibe Code. Merge uniquement après CI verte + revue Vibe + GO PO. Les sessions suivantes (tuning du brief, nouvelles veines d'humour) seront cadencées par les notes réelles : expecter 1 à 2 sessions d'ajustement du brief après les premières vraies sessions.

## 8. Workflow full-mobile

- Développement : sessions Vibe Code web depuis mobile. Tout prompt livré avec estimation de tokens et recommandation de modèle justifiée.
- CI = poste machine unique : tout ce qui doit tourner tourne dans la CI ou dans la session. Pas d'exécution locale PO.
- Recette PO : sur le téléphone, contre l'URL Pages déployée. Doctrine LIGHT/FULL appliquée, arbitrage noté par lot ci-dessus.
- Accès hors chat : repo GitHub consulté directement depuis le navigateur mobile (PR, Actions, releases). Cette conversation Vibe Work = chef de projet, audits, arbitrages, prompts.
- Doctrine inchangée : Vibe ne merge jamais sans GO PO ; aucun secret dans le repo ; un défaut non anticipé devient un test de non-régression permanent.

## 9. Critères d'acceptation V0.1

1. PWA installable sur iOS et Android, lancement plein écran en un tap.
2. Session complète de 3 minutes en streaming, sans blocage ni erreur non gérée.
3. Les réactions pendant la session influencent la suite (vérifiable en mode démo par scénario scripté).
4. Aucun lien externe affiché ni cliquable (test e2e).
5. Notation /10 persistée ; streak exact au changement de jour ; historique et moyenne justes (tests unitaires).
6. Profil d'humour éditable et injecté dans le brief (test).
7. Mode démo complet sans clé, e2e vert en CI sans réseau.
8. Clé jamais dans le repo, ni dans les logs, ni stockée côté Worker.
9. CI verte obligatoire avant merge ; Pages et Worker déployés automatiquement sur main.
10. Sur le téléphone : app ouverte en moins de 2 s, session lancée en moins de 3 taps.

## 10. Setup manuel PO (une seule fois, ~10 minutes, avant le Lot 1)

1. Créer un compte Cloudflare gratuit (workers.dev), puis soit copier-coller worker/relay.js dans le dashboard, soit laisser la CI déployer via wrangler (dans ce cas : token API Cloudflare + account ID dans les secrets GitHub CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID, et variable de repo DEPLOY_WORKER=true).
2. Vérifier que la Mistral GitHub App a accès au repo (nécessaire aux sessions Vibe Code).
3. Après le Lot 0 déployé : ouvrir l'URL Pages sur le téléphone, « Ajouter à l'écran d'accueil », saisir la clé Mistral dans Paramètres, « Tester la connexion ».

## 11. Risques et angles morts

- ⚠️ Qualité d'humour : la réussite du produit dépend du brief comédien et de sa boucle d'amélioration. Les premières vraies notes dicteront 1 à 2 sessions de tuning. Aucune garantie de 10/10 : l'objectif est la trajectoire (moyenne qui monte).
- ⚠️ Safari/iOS : un PWA peu utilisé peut voir son localStorage purgé par iOS. L'usage quotidien de l'app est la meilleure protection ; risque assumé en V0.1.
- ⚠️ Relay public : l'origine est restreinte à l'URL Pages ; un abus depuis une autre origine est bloqué par le navigateur. Le relay sans clé stockée n'a aucune valeur pour un attaquant.
- ℹ️ Coût API : une session ≈ 2 000 à 5 000 tokens avec mistral-large-latest, soit un coût marginal au quotidien.
- ℹ️ Génération d'images : hors V0.1. Disponibilité et coût via l'API Mistral à vérifier avant tout chantier V0.2.

## 12. Prompt — Lot 0 « Socle » (à coller dans Vibe Code)

Estimation : ~2 600 tokens. Modèle recommandé : mistral-large-latest (session fondatrice multi-fichiers : scaffold, PWA, CI double déploiement ; la précision prime au Lot 0).

---

PRÉCONDITIONS (vérifier avant tout ; si une seule manque : STOP et expliquer, ne rien créer) :
1. Le repo contient docs/cadrage/DOSSIER.md — le lire intégralement avant de coder ; il fait autorité.
2. Créer la branche de travail lot-0-socle depuis main.
3. Aucun secret n'existe dans le repo ; n'en introduire aucun.

MISSION — Lot 0 « Socle » uniquement. Ne pas coder le moteur de session, la notation, le streak ni le profil.
1. Scaffold Vite + React + TypeScript strict + Tailwind CSS.
2. PWA installable : manifest (nom « Hahaha », couleur signature, icônes simples générées), service worker minimal (shell offline), vérifier l'installabilité.
3. Écrans navigables vides : Accueil (bouton LANCER factice), Session (placeholder « Lot 1 »), Historique, Profil, Paramètres.
4. Paramètres fonctionnel : clé Mistral (saisie masquée, stockée localStorage, jamais loggée), modèle (défaut mistral-large-latest), URL relay (défaut https://hahaha-relay.VOTRE-SOUS-DOMAINE.workers.dev, éditable), mode démo on/off — persistance localStorage testée.
5. Mode démo : noyau technique (flag global + 2 contenus pré-écrits d'exemple). Le catalogue complet vient au Lot 1.
6. Relay CORS pass-through : worker/relay.js (+ wrangler.toml). Origine autorisée = URL Pages uniquement. Aucun stockage, aucun log, streaming SSE pass-through intact.
7. CI GitHub Actions (.github/workflows/ci.yml) :
   - PR : typecheck (tsc --noEmit) + vitest + build + e2e Playwright (chromium installé par la CI, mode démo forcé, zéro appel réseau).
   - push main : même batterie + déploiement GitHub Pages (actions/configure-pages) + déploiement Worker conditionné à la variable de repo DEPLOY_WORKER=true.
8. Tests : vitest minimaux (persistance Paramètres, navigation), 1 e2e smoke (l'app charge, navigation entre écrans, les Paramètres persistent après rechargement).
9. README court : lancer en mode démo, structure du projet, ce que fait la CI.
10. Tout le déploiement est dans le YAML : ne rien déployer ni configurer à la main, ni GitHub Pages ni Cloudflare.

INTERDITS : aucun appel réseau réel dans les tests ; aucun secret nulle part ; ne pas modifier docs/cadrage/DOSSIER.md ; ne pas anticiper les lots 1 à 4.

BATTERIE de fin de session (exécuter et rapporter intégralement) : typecheck + vitest + build + e2e. Recette : LIGHT (scaffold, sans moteur).

LIVRAISON : commits sur lot-0-socle, puis PR vers main avec description structurée (périmètre, batterie, limites connues). NE PAS MERGER — le PO fusionne après revue et CI verte.