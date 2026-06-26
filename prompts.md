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
- Shared types live in `shared-types/` and are imported via `@shared/*` path alias.

## Current storage
- www-api: JSON files on disk, one file per channelId under `data/quests/`.
- Migration target: Prisma + SQLite (branch `agent-codec`).

## Branch
- `main` — stable reference
- `agent-codec` — active work branch (Prisma migration + fixes)

## Stack
- Node.js 24, TypeScript 5, pnpm
- Express 4 (www-api)
- Discord.js 14 (bot-quests)
- drz-ts-botapplication (local lib link) — wraps Discord.js client lifecycle
- Prisma + SQLite (target for www-api)

## Known issues (to fix on agent-codec)
- www-api/package.json: @types/jest + ts-jest in `dependencies` instead of `devDependencies`
- www-api/package.json: typescript@4.9.5 (other packages on ^5.x)
- www-api/package.json: @types/express@^5 while express@4 is installed
- www-api/src/lib/quests.ts: mixed ES export + module.exports at bottom (legacy, to clean)
- bot-quests/package.json: @tsconfig/node18 + @types/node@^18 on Node 24
- bot-quests/package.json: jest/ts-jest missing from devDependencies despite tests present
