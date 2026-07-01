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
- Les types partagés viennent du package `npc-quests-shared-types` (dossier `shared-types/`, dep `workspace:*`) — importés par leur nom : `from 'npc-quests-shared-types'`
- Pas de secrets dans le code — tokens, clés API uniquement dans `.env.*` (non commités)

## Stack
- Node.js 24, TypeScript 6, pnpm **workspace** (monorepo : `pnpm-workspace.yaml` + lockfile racine unique ; deps internes en `workspace:*`, sauf `drz-ts-botapplication` externe en `link:`)
- Express 5 (www-api)
- Discord.js 14 (bot-quests)
- Prisma + SQLite (cible pour www-api — migration en cours sur branch `agent-codec`)
- Jest + ts-jest + supertest (tests e2e www-api)

## Branche active
`agent-codec` — migration Prisma + corrections

## Commandes utiles

### Racine (workspace)
```bash
pnpm install        # un seul install pour tout le monorepo (lockfile racine)
pnpm -r build       # build topologique (shared-types → api-client → www-api/bot)
pnpm -r test        # tous les tests
# ou par paquet : pnpm --filter npc-quests-api build  (alias: pnpm build:api / build:bot / build:client / build:types)
```
> Les hooks `prebuild` en `cd` ont disparu : l'ordre de build est géré par le
> graphe workspace. Builder un paquet seul suppose ses deps déjà buildées — depuis
> la racine, préférer `pnpm -r build` ou `pnpm --filter <pkg>... build`.

### www-api
```bash
pnpm --filter npc-quests-api start   # dev (ts-node)
pnpm --filter npc-quests-api test    # tests e2e (Jest + supertest)
```

### bot-quests
```bash
pnpm --filter npc-quests build       # compile
pnpm --filter npc-quests start       # lance le bot compilé
pnpm --filter npc-quests register    # enregistre les slash commands Discord
```

### api-client
```bash
pnpm --filter npc-quests-api-client build
pnpm --filter npc-quests-api-client test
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
- `tsconfig` : `rootDir` local (`.` en base, `./src` dans les `tsconfig.build.json`) → `dist/` plat (`dist/index.js`). L'ancien `rootDir: "../"` (qui produisait `dist/www-api/src/…`, `dist/api-client/src/…`) a été retiré : le workspace résout `shared-types` via son `.d.ts`, plus besoin de couvrir le monorepo
- `baseUrl` et `ignoreDeprecations` retirés de tous les tsconfig : `baseUrl` était déprécié **et inutilisé** (aucun `paths`, imports relatifs ou par nom de package). Il n'imposait `ignoreDeprecations: "6.0"` que pour TS 6 — token rejeté par un tsserver TS 5.x (VSCode) → tsconfig « en rouge ». Ne pas les réintroduire
- `package.json` racine — override pnpm `@types/express-serve-static-core@5.0.7` : la 5.1.x fait passer `ParamsDictionary` à `string | string[]` et casse les routes www-api. Ne pas retirer sans adapter le code (`req.params`).
- Le champ `files: ["dist"]` (api-client, bot-quests) est requis par `pnpm deploy` : sans lui, deploy suit `.gitignore` et exclut le `dist/`.

## Vérification Docker
Le contexte de build est **`npc-quests/`** (et non `discobots/`). Le `.dockerignore` à la racine de `npc-quests/` s'applique.

Les Dockerfiles suivent le pattern **manifests-first** : ils copient `pnpm-workspace.yaml`, le `package.json` racine, le lockfile racine et **tous** les `package.json` des membres (requis pour valider le lockfile gelé), font un `pnpm install --frozen-lockfile --filter <pkg>...`, puis copient les sources et buildent. Les images **prod** produisent ensuite un bundle autonome via `pnpm deploy --legacy --prod` (deps workspace matérialisées en vrai, sans symlink).

Après tout changement de dépendances (`package.json`, `pnpm-lock.yaml`) ou changement structurel (nouveau fichier source, `tsconfig.json`, `Dockerfile`), vérifier que les images buildent :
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
> `pnpm deploy` matérialise les deps `workspace:*` mais **pas** le `link:` externe : le runner du bot réinjecte donc `drz-ts-botapplication` depuis le vendor (seul cas manuel restant).
> ⚠️ `docker-compose.prod.yml` construit le service `bot` avec `context: ../..` alors que les Dockerfiles attendent le contexte `npc-quests/` (comme `api`). Incohérence pré-existante à trancher avant un déploiement compose prod.

Les tests utilisent `supertest` + une instance Express en mémoire + données temporaires sur disque.
Après migration Prisma : les tests utiliseront une DB SQLite in-memory (`:memory:`).
