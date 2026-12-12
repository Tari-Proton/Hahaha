# Hahaha

daily dose of laught — PWA installable, 100 % locale (localStorage), relay CORS pass-through vers l'API Mistral.

## Lancer en mode démo

```bash
npm ci
VITE_FORCE_DEMO=true npm run build
npm run preview -- --port 4173
```

Ouvrir http://127.0.0.1:4173/Hahaha/ — aucune clé API requise, zéro appel réseau.

Développement : `npm run dev` (puis http://localhost:5173/Hahaha/).

## Structure

- `src/` — app React + TypeScript strict : routeur hash (`router.ts`), écrans (`screens/`), paramètres persistés en localStorage (`settings/`), moteur de session (`session/` : brief comédien, streaming SSE via le relay, persistance des sessions notées, capture des bits à chaque fin de salve via classification heuristique locale `veines.ts`), profil d'humour (`profile/`), mode démo complet (`demo/` : catalogue de 11 contenus scriptés + moteur).
- `public/` — `manifest.webmanifest`, service worker minimal (shell offline) `sw.js`, icônes générées par `node scripts/gen-icons.mjs`.
- `worker/` — relay CORS pass-through Cloudflare (`relay.js` + `wrangler.toml`) : une seule origine autorisée (`https://tari-proton.github.io`, l'origine du site Pages, sans chemin), aucun stockage, aucun log, streaming SSE intact.
- `e2e/` — smoke + session FULL en mode démo + shell offline (réseau coupé via `context.setOffline(true)` : app servie par le service worker, navigation et session démo complète hors ligne, zéro réponse hors service worker) — chromium, mode démo forcé, session raccourcie via `VITE_DEMO_DURATION_SECONDS=8` pour la CI, tout appel réseau externe bloqué et asserté nul.
- `.github/workflows/ci.yml` — toute la CI et les déploiements.

## Ce que fait la CI

- **PR vers main** : `tsc --noEmit` + vitest + build Vite + e2e Playwright (chromium installé par la CI, `VITE_FORCE_DEMO=true`, zéro appel réseau).
- **Push sur main** : la même batterie, puis déploiement GitHub Pages (`actions/configure-pages`) et déploiement du Worker via wrangler uniquement si la variable de repo `DEPLOY_WORKER=true` (secrets attendus : `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, posés par le PO).

## Profil d'humour et anti-répétition

Chaque session notée alimente automatiquement un profil d'humour (ton, thèmes, styles, niveau d'absurdité), consultable et éditable dans l'écran Profil ; les champs réglés à la main priment sur l'auto-alimentation. Le profil est injecté dans le brief comédien de la session suivante. En parallèle, chaque salve assistant d'une session réelle est enregistrée comme un bit `{ type, label }` (type = classification heuristique locale et déterministe dans `src/session/veines.ts`, zéro appel IA ; label = première ligne de la salve tronquée à 80 caractères) ; les labels des bits récents sont transmis au brief pour ne jamais re-servir un contenu déjà joué.

Aucun secret dans le repo ; la clé Mistral ne vit que dans le localStorage du téléphone.

## Batteries utiles

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest
npm run build       # build Vite
npm run test:e2e    # build mode démo forcé + playwright (chromium requis)
```
