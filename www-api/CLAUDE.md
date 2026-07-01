# www-api — CLAUDE.md

## Rôle
API REST Express (TypeScript). Source de vérité pour toutes les données du projet NPC Quests.
Seul point d'accès aux données — le bot et le frontend passent exclusivement par cette API.

## Stack
- Node.js 24, TypeScript 6, Express 5, pnpm
- Stockage actuel : JSON fichiers sur disque
- Stockage cible : Prisma + SQLite (`prisma/schema.prisma`)
- Tests : Jest + ts-jest + supertest

## Structure
```
www-api/
├── src/
│   ├── index.ts              — Bootstrap Express, middlewares, routes
│   ├── lib/
│   │   ├── quests.ts         — Logique métier quêtes (accès données)
│   │   └── users.ts          — Logique métier utilisateurs (accès données)
│   ├── routes/
│   │   ├── quests.ts         — Routes /quests
│   │   ├── channels.ts       — Routes /channels
│   │   └── users.ts          — Routes /users
│   └── middlewares/
│       └── common.ts         — errorHandler, noIndexHandler, notFoundHandler
├── test/
│   ├── quests.e2e.test.ts    — Tests e2e quêtes (supertest)
│   ├── channels.e2e.test.ts  — Tests e2e channels (supertest)
│   └── users.e2e.test.ts     — Tests e2e utilisateurs (supertest)
├── scripts/
│   └── migrateProjectBotData.ts  — Migration données JSON legacy
├── prisma/                   — À CRÉER (migration en cours)
│   └── schema.prisma
└── prompts.md                — Guide routes/payloads API
```

## Commandes
```bash
pnpm install
pnpm start          # dev (ts-node)
pnpm test           # 16 tests e2e — doivent rester verts
```

## Vérification Docker
Le contexte de build est **`npc-quests/`** (parent de ce dossier), pas `discobots/`.
```bash
# Depuis npc-quests/
docker build -f www-api/Dockerfile.prod -t npc-quests-api:test .
# ou, depuis www-api/ :  pnpm docker:build

pnpm build          # compile vers dist/ (tsc -p tsconfig.build.json, exclut test/)
```

## Import des types partagés
```typescript
import { QuestObject, User, UserSettings } from 'npc-quests-shared-types';
```
Package `npc-quests-shared-types` (`link:../shared-types`, devDep) ; tests Jest mappés vers la source via `moduleNameMapper`.

## Migration Prisma (TODO)
1. `pnpm add @prisma/client && pnpm add -D prisma`
2. `npx prisma init --datasource-provider sqlite`
3. Définir les modèles dans `prisma/schema.prisma` (Quest, Player, Tag, User)
4. Réécrire `src/lib/quests.ts` — remplacer `fs` par `PrismaClient`
5. Réécrire `src/lib/users.ts` — remplacer `fs` par `PrismaClient`
6. Script `scripts/migrateToSqlite.ts` — importer les JSON existants
7. Adapter les tests e2e (DB in-memory `:memory:` pour les tests)
8. Mettre à jour `Dockerfile.prod` : `prisma generate` + `prisma migrate deploy` au démarrage

## Conventions
- Tous les `userId` sont des `string` (snowflakes Discord bruts)
- Toutes les dates sont des ISO strings
- Soft delete via `dateDeleted` (undelete supporté)
- Les IDs de quêtes sont générés alphabétiquement (ex: `AA`, `AB`, ...) — logique dans `_generateID()`
- Réponses d'erreur en JSON `ErrorResponse` (`{ error }`) ; les erreurs typées (`ValidationError` → 400, `NotFoundError` → 404) remontent au `errorHandler` central
- `dotenv` est chargé une seule fois (dans `index.ts`) ; les libs lisent `DATA_PATH` paresseusement
- Pas de secrets dans le code
