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
│   │   └── openai-dall-e.ts  — Génération d'images via DALL-E (optionnel)
│   └── types/
│       └── QuestObject.ts    — Types locaux (à préférer ceux de @shared/* si possible)
└── test/
    └── lib/
        └── discobot-helpers.test.ts
```

## Commandes
```bash
pnpm install
pnpm build          # compile (déclenche prebuild: api-client + drz-ts-botapplication)
pnpm start          # lance le bot compilé
pnpm register       # enregistre les slash commands sur Discord
pnpm resetdaily     # reset les quêtes daily manuellement
```

## Vérification Docker
Après tout changement de dépendances ou changement structurel, vérifier le build depuis la racine `discobots/` :
```bash
docker build -f npc-quests/bot-quests/Dockerfile.prod -t npc-quests-bot:test .
```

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
- `userId` est toujours un `number`
- Importer les types depuis `@shared/*` (`../shared-types/`)
- Le `prebuild` reconstruit automatiquement `api-client` et `drz-ts-botapplication`

## Import types partagés
```typescript
import { QuestObject } from '@shared/QuestObject';
```

## Utilisation du client API
```typescript
import { NpcQuestsApiClient } from 'npc-quests-api-client';
const client = new NpcQuestsApiClient({ baseUrl: process.env.API_URL! });
const quests = await client.listQuests(channelId);
```
