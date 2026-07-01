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
```bash
pnpm install
pnpm build          # compile (déclenche prebuild: shared-types + api-client)
pnpm start          # lance le bot compilé
pnpm register       # enregistre les slash commands sur Discord
pnpm resetdaily     # reset les quêtes daily manuellement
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
Le `prebuild` local (rebuild api-client + lib) reste utilisé par `pnpm build` en dev ; le build Docker le contourne (`tsc` direct) car la lib vendorée n'a pas ses sources.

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
- Le `prebuild` reconstruit automatiquement `shared-types`, `api-client` et `drz-ts-botapplication`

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
