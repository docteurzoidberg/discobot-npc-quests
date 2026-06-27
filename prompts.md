# NPC Quests — Project Context

## What this is
Monorepo for the **NPC Quests** system: a Discord bot that lets users track quests in channels, backed by a private REST API and a typed client library.

## Structure
```
npc-quests/
├── www-api/        — Express REST API (TypeScript). Source of truth for all data.
├── bot-quests/     — Discord bot (TypeScript). Consumes www-api exclusively via api-client.
├── api-client/     — Typed fetch client (TypeScript). Used by bot-quests, tests, future frontend.
├── shared-types/   — Shared TypeScript interfaces (QuestObject, User). No runtime code.
├── docker-compose.dev.yml
└── docker-compose.prod.yml
```

## Key rules
- The bot NEVER accesses data directly — all reads/writes go through www-api via HTTP.
- `userId` is always a number (Discord snowflake cast to number).
- All dates are ISO strings.
- Quests support soft delete via `dateDeleted` (undelete supported).
- Shared types live in `shared-types/`, published as the `npc-quests-shared-types` package and imported by name (`from 'npc-quests-shared-types'`).
- API error responses use the shared `ErrorResponse` shape (`{ error }`, JSON).

## Current storage
- www-api: JSON files on disk, one file per channelId under `data/quests/`.
- Migration target: Prisma + SQLite (branch `agent-codec`).

## Branch
- `main` — stable reference
- `agent-codec` — active work branch (Prisma migration + fixes)

## Stack
- Node.js 24, TypeScript 6, pnpm
- Express 5 (www-api)
- Discord.js 14 (bot-quests)
- drz-ts-botapplication (local lib link) — wraps Discord.js client lifecycle
- Prisma + SQLite (target for www-api)

## Known issues (to fix on agent-codec)
- www-api: several lib functions (update / addPlayer / removePlayer / addTag / removeTag / reset) and their `NpcQuestsApiClient` methods have no wired route yet — calling them 404s. See `www-api/prompts.md` for the expected routes.
- www-api `src/lib/quests.ts` / `users.ts`: still file-based JSON; to be rewritten on the Prisma migration.
