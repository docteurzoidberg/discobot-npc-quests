# NPC Quests — CLAUDE.md

## Projet
Monorepo pour le système NPC Quests : bot Discord qui permet de gérer des quêtes par channel, avec une API REST privée, un client typé, et des types partagés.

## Structure
```
npc-quests/
├── www-api/        — API Express (TypeScript). Source de vérité pour toutes les données.
├── bot-quests/     — Bot Discord (TypeScript). Consomme www-api exclusivement via api-client.
├── api-client/     — Client fetch typé (TypeScript). Utilisé par bot-quests et les tests.
├── shared-types/   — Interfaces TypeScript partagées (QuestObject, User). Pas de code runtime.
├── docker-compose.dev.yml
└── docker-compose.prod.yml
```

Librairie externe liée localement :
- `../../libs/drz-ts-botapplication` — wrapper Discord.js pour le cycle de vie du bot

## Règles absolues
- Le bot n'accède JAMAIS aux données directement — tout passe par www-api via HTTP
- `userId` est toujours une `string` (snowflake Discord brut, jamais casté en number : un snowflake dépasse Number.MAX_SAFE_INTEGER)
- Toutes les dates sont des ISO strings
- Les quêtes supportent la suppression douce via `dateDeleted` (undelete possible)
- Les types partagés viennent du package `npc-quests-shared-types` (dossier `shared-types/`, `link:`) — importés par leur nom : `from 'npc-quests-shared-types'`
- Pas de secrets dans le code — tokens, clés API uniquement dans `.env.*` (non commités)

## Stack
- Node.js 24, TypeScript 6, pnpm
- Express 5 (www-api)
- Discord.js 14 (bot-quests)
- Prisma + SQLite (cible pour www-api — migration en cours sur branch `agent-codec`)
- Jest + ts-jest + supertest (tests e2e www-api)

## Branche active
`agent-codec` — migration Prisma + corrections

## Commandes utiles

### www-api
```bash
cd www-api
pnpm install
pnpm start          # dev (ts-node)
pnpm test           # tests e2e (Jest + supertest)
pnpm build          # compile vers dist/
```

### bot-quests
```bash
cd bot-quests
pnpm install
pnpm build          # compile (inclut prebuild: api-client + drz-ts-botapplication)
pnpm start          # lance le bot compilé
pnpm register       # enregistre les slash commands Discord
```

### api-client
```bash
cd api-client
pnpm install
pnpm build          # compile vers dist/
pnpm test           # tests
```

## Variables d'environnement
Copier `.env.sample` → `.env` dans chaque sous-projet concerné.

Clés nécessaires pour le bot (`bot-quests/.env`) :
- `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`
- `API_URL` (ex: `http://localhost:5000`)
- `OPENAI_API_KEY`, `USE_DALLE` (optionnel)

Clé nécessaire pour l'API (`www-api/.env`) :
- `API_PORT` (défaut: 5000)
- `DATA_PATH` (stockage JSON actuel, sera remplacé par Prisma)

## État de la migration Prisma (en cours)
- Stockage actuel : fichiers JSON sur disque (`data/quests/<channelId>.json`, `data/users/<userId>.json`)
- Cible : Prisma + SQLite dans `www-api/prisma/`
- `www-api/src/lib/quests.ts` et `users.ts` : à réécrire avec `PrismaClient`
- Un script de migration JSON → SQLite sera fourni (`www-api/scripts/migrateToSqlite.ts`)

## Points d'attention
- `www-api/src/lib/quests.ts` : un seul bloc d'export ES en bas du fichier (les ex-`module.exports` mixtes ont été nettoyés)
- `tsconfig.json` : `rootDir` est `../` (monorepo) pour couvrir `shared-types/` hors du sous-projet
- `ignoreDeprecations: "6.0"` présent partout — TypeScript 6, `baseUrl` déprécié mais fonctionnel

## Vérification Docker
Le contexte de build est **`npc-quests/`** (et non `discobots/`). Le `.dockerignore` à la racine de `npc-quests/` s'applique.

Après tout changement de dépendances (`package.json`, `pnpm-lock.yaml`) ou changement structurel (nouveau fichier source, modification de `tsconfig.json`, `Dockerfile`), vérifier que les images Docker buildent correctement :
```bash
# Depuis npc-quests/
docker build -f www-api/Dockerfile.prod -t npc-quests-api:test .

# bot-quests dépend de la lib externe drz-ts-botapplication (hors npc-quests/).
# Docker ne peut pas COPY hors du contexte : on vendore d'abord son dist prébuildé.
(cd bot-quests && pnpm vendor:deps)
docker build -f bot-quests/Dockerfile.prod -t npc-quests-bot:test .
# Raccourci équivalent : (cd bot-quests && pnpm docker:build)
```
Les builds doivent passer sans erreur avant de commiter.

> `bot-quests/vendor/` (dist vendoré de `drz-ts-botapplication`) est gitignoré et régénéré par `pnpm vendor:deps`.

Les tests utilisent `supertest` + une instance Express en mémoire + données temporaires sur disque.
Après migration Prisma : les tests utiliseront une DB SQLite in-memory (`:memory:`).
