---
name: npc-api
description: Query and test the npc-quests www-api (Express REST API). Use whenever the user wants to hit, test, debug, curl, or inspect the www-api endpoints (quests, channels, users/settings) on the local, dev-docker, or prod target. Provides the napi.sh curl helper and the full endpoint reference.
---

# npc-api — query & test the www-api

Hub skill for talking to the `www-api` REST API directly. Use the `napi.sh`
helper for every request; it handles target selection, JSON pretty-printing, and
shows the HTTP status.

Domain companions: `npc-api-quests`, `npc-api-users`, `npc-api-channels`.

## The helper: napi.sh

```bash
.claude/skills/npc-api/napi.sh [-t TARGET] <METHOD> <PATH> [JSON_BODY]
```

- `TARGET` ∈ `local | dev | prod` (default in `targets.env`).
- `METHOD` ∈ `GET | POST | PUT | DELETE`.
- `PATH` must start with `/` (e.g. `/quests/123456789012345678`).
- `JSON_BODY` is a raw JSON string, only for POST/PUT/DELETE.

The script is at `.claude/skills/npc-api/napi.sh` — call it by that path (run via
`bash .claude/skills/npc-api/napi.sh ...` if it is not executable).

## Targets (local / dev / prod)

Defined in `.claude/skills/npc-api/targets.env`:

| Target | Default URL              | What it is |
|--------|--------------------------|------------|
| local  | `http://localhost:5000`  | ts-node dev (`cd www-api && pnpm start`) |
| dev    | `http://localhost:5000`  | docker-compose.dev container (host-mapped `5000:5000`) |
| prod   | _(unset — configure it)_ | the production API |

Resolution order (first match wins):
1. `API_URL=...` env — explicit one-off override, ignores targets.
2. `-t TARGET` flag, or `$NAPI_TARGET`.
3. `NAPI_DEFAULT_TARGET` from `targets.env` (currently `local`).

**Prod is not configured yet.** To enable it, set `NAPI_URL_PROD` in
`targets.env` to the real URL, then optionally flip `NAPI_DEFAULT_TARGET="prod"`.
Until then, `-t prod` errors out asking for the URL.

Examples:
```bash
# Default target
bash .claude/skills/npc-api/napi.sh GET /channels

# Pick a target explicitly
bash .claude/skills/npc-api/napi.sh -t dev  GET /quests/123456789012345678
bash .claude/skills/npc-api/napi.sh -t prod GET /users

# One-off URL override (e.g. an alt port)
API_URL=http://localhost:5001 bash .claude/skills/npc-api/napi.sh GET /channels
```

## Conventions (apply everywhere)

- `userId` is always a **string** (Discord snowflake); never cast to number.
- `channelId` must be **numeric** (regex `^[0-9]+$`).
- `questId` is a generated alphabetical id (`AA`, `AB`, …); in paths it must
  match `^[a-zA-Z0-9]{2,}$`. It is **case-insensitive** on lookup.
- All dates are **ISO strings**.
- Quests use **soft delete** via `dateDeleted` (null = active) and can be undeleted.
- No auth — the API assumes a trusted internal network.

## Endpoint map (source of truth = the route files)

Quests — `www-api/src/routes/quests.ts`:
- `POST   /quests/:channelId`                         create quest
- `GET    /quests/:channelId`                         list quests (404 if none)
- `GET    /quests/:channelId/:questId`                get one (404 if missing)
- `PUT    /quests/:channelId/:questId/start/:userId`  start
- `PUT    /quests/:channelId/:questId/stop/:userId`   stop
- `PUT    /quests/:channelId/:questId/complete/:userId` complete
- `PUT    /quests/:channelId/:questId/uncomplete`     uncomplete
- `DELETE /quests/:channelId/:questId`                soft delete
- `PUT    /quests/:channelId/:questId/undelete`       undelete

Channels — `www-api/src/routes/channels.ts`:
- `GET /channels`            all channel ids
- `GET /channels/withquests` channel ids that have ≥1 quest

Users — `www-api/src/routes/users.ts`:
- `GET    /users`                          list users `[{id, settings}]`
- `GET    /users/:userId/settings`         get settings object
- `PUT    /users/:userId/settings`         replace settings (body = object)
- `GET    /users/:userId/settings/:key`    get one setting (404 if absent)
- `PUT    /users/:userId/settings/:key`    set one setting (body `{value}`)
- `DELETE /users/:userId/settings/:key`    delete one setting (404 if absent)

See `REFERENCE.md` (this folder) for payloads, gotchas, and per-endpoint examples.

> ⚠️ The lib (`src/lib/quests.ts`) also implements `update`, `addPlayer`,
> `removePlayer`, tag add/remove and daily-reset, and `www-api/prompts.md`
> documents routes for them — **but those are NOT mounted as HTTP routes**.
> Only the endpoints listed above are reachable over HTTP.
