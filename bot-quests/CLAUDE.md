# bot-quests — CLAUDE.md

## Rôle
Bot Discord (TypeScript) pour le système NPC Quests.
Gère les slash commands `/quest *` et consomme `www-api` exclusivement via `NpcQuestsApiClient`.

## Stack
- Node.js 24, TypeScript 6, Discord.js 14, pnpm
- Framework bot : `drz-ts-botapplication` (lien local `../../libs/drz-ts-botapplication`)
- Client API : `npc-quests-api-client` (lien local `../api-client`)

## Structure
```
bot-quests/
├── src/
│   ├── index.ts              — Point d'entrée : initialise BotApplication
│   ├── register.ts           — Enregistre les slash commands Discord
│   ├── resetdaily.ts         — Reset journalier des quêtes daily
│   ├── commands/
│   │   └── quest.ts          — Commande /quest (create, start, stop, complete...)
│   ├── lib/
│   │   ├── openai-dall-e.ts  — Génération d'images via DALL-E (optionnel)
│   │   └── tppt-api.ts       — Upload d'images vers tppt
│   └── types/
│       └── BotConfig.ts      — Config du bot
└── (pas de suite de tests pour l'instant)
```

> Les types de quêtes/users s'importent directement du package `npc-quests-shared-types`
> (l'ancien shim `src/types/QuestObject.ts` a été supprimé).

## Commandes
Monorepo pnpm workspace : installer/builder depuis la **racine** (`pnpm install`,
`pnpm -r build`). Les deps internes (`api-client`, `shared-types`) sont des
`workspace:*` buildées avant le bot par l'ordre topologique ; `drz-ts-botapplication`
reste `link:` (externe).
```bash
pnpm --filter npc-quests build       # compile le bot (deps supposées déjà buildées)
pnpm --filter npc-quests start       # lance le bot compilé
pnpm --filter npc-quests register    # enregistre les slash commands sur Discord
pnpm --filter npc-quests resetdaily  # reset les quêtes daily manuellement
```

## Vérification Docker
Le contexte de build est **`npc-quests/`** (parent de ce dossier), pas `discobots/`.

La lib `drz-ts-botapplication` vit hors de `npc-quests/` (partagée, repo git séparé) : Docker ne peut pas la `COPY` depuis un contexte `npc-quests/`. On vendore donc son **dist prébuildé** dans `bot-quests/vendor/` (gitignoré) via `pnpm vendor:deps`, puis le Dockerfile reproduit le layout monorepo en interne pour que les `link:` résolvent.
```bash
# Tout-en-un depuis bot-quests/ :
pnpm docker:build          # = vendor:deps + docker build (contexte npc-quests/)

# Ou manuellement, depuis npc-quests/ :
(cd bot-quests && pnpm vendor:deps)
docker build -f bot-quests/Dockerfile.prod -t npc-quests-bot:test .
```
Le Dockerfile prod produit un bundle autonome via `pnpm deploy --legacy --prod` : il matérialise `api-client` (workspace) en vrai dossier, mais **pas** le `link:` externe — le runner réinjecte donc `drz-ts-botapplication` depuis le vendor. Le champ `files: ["dist"]` du bot est requis pour que deploy embarque le `dist/` (sinon exclu via `.gitignore`).

## Variables d'environnement (`bot-quests/.env`)
```
DISCORD_TOKEN=...
DISCORD_CLIENT_ID=...
DISCORD_GUILD_ID=...
API_URL=http://localhost:5000
BOT_NAME=NPC-Quests
BOT_VERSION=1.0.0-dev
BOT_INVISIBLE=false
OPENAI_API_KEY=...   # optionnel
USE_DALLE=false
```

## Règles
- Ne jamais accéder aux données directement — tout passe par `NpcQuestsApiClient`
- `userId` est toujours une `string` (snowflake Discord brut)
- Importer les types depuis le package `npc-quests-shared-types`
- `api-client` et `shared-types` sont des deps `workspace:*` (buildées avant le bot via `pnpm -r build`) ; `drz-ts-botapplication` reste `link:` externe

## Import types partagés
```typescript
import { QuestObject } from 'npc-quests-shared-types';
```

## Utilisation du client API
```typescript
import { NpcQuestsApiClient } from 'npc-quests-api-client';
const client = new NpcQuestsApiClient({ baseUrl: process.env.API_URL! });
const quests = await client.listQuests(channelId);
```
