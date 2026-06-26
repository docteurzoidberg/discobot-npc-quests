# www-api — endpoint reference

Source of truth: the route files under `www-api/src/routes/`. This reflects the
**actually mounted** HTTP routes (not the broader lib surface).

All examples use the helper; pick a target with `-t local|dev|prod`:
```bash
napi() { bash .claude/skills/npc-api/napi.sh "$@"; }
```

---

## Quests — `/quests` (`src/routes/quests.ts`)

### Create — `POST /quests/:channelId`
Body fields read by the handler: `id, title, description, createdBy, dateCreated,
players, give, image, icon`.

Required (validated in `lib/quests.ts._checkQuestObject`, else **500**):
- `id` — **must be present** even though the server ignores it and generates the
  real id (`_getNextUnusedGlobalQuestId`, alphabetical `AA`, `AB`, …). Pass any
  placeholder, e.g. `"x"`.
- `title`, `description` — non-empty strings.
- `createdBy` — number (the route also rejects missing `createdBy` with **400**).
- `players` — array of `{ id }` (the route maps over it; omitting it crashes).
- `icon` — non-empty string.

Optional: `dateCreated` (ISO; defaults to now), `give`, `image`.
The server sets `dateCreated`/`dateUpdated` to now and `tags: []`.

```bash
napi POST /quests/123456789012345678 \
  '{"id":"x","title":"Slay the dragon","description":"Bring back its scale","createdBy":42,"icon":"⚔️","players":[{"id":42}],"give":"100 gold"}'
```

### List — `GET /quests/:channelId`
Returns the full quest array for the channel (includes soft-deleted ones).
Returns **404** `"No quests found"` when the channel has zero quests
(the api-client maps that to `[]`).
```bash
napi GET /quests/123456789012345678
```

### Get one — `GET /quests/:channelId/:questId`
**404** `"Quest not found"` if missing. `questId` is case-insensitive.
```bash
napi GET /quests/123456789012345678/AA
```

### Start — `PUT /quests/:channelId/:questId/start/:userId`
Sets `startedBy`/`dateStarted`. Errors (**500**) if already started.
```bash
napi PUT /quests/123456789012345678/AA/start/42
```

### Stop — `PUT /quests/:channelId/:questId/stop/:userId`
Clears `startedBy`/`dateStarted`. Errors if not started.
```bash
napi PUT /quests/123456789012345678/AA/stop/42
```

### Complete — `PUT /quests/:channelId/:questId/complete/:userId`
Sets `completedBy`/`dateCompleted`.
```bash
napi PUT /quests/123456789012345678/AA/complete/42
```

### Uncomplete — `PUT /quests/:channelId/:questId/uncomplete`
Clears `completedBy`/`dateCompleted`. **404** JSON `{error}` if quest missing.
No `userId` in the path.
```bash
napi PUT /quests/123456789012345678/AA/uncomplete
```

### Soft delete — `DELETE /quests/:channelId/:questId`
Sets `dateDeleted` (quest stays in the list). **404** JSON `{error}` if missing.
```bash
napi DELETE /quests/123456789012345678/AA
```

### Undelete — `PUT /quests/:channelId/:questId/undelete`
Clears `dateDeleted`. **404** JSON `{error}` if missing.
```bash
napi PUT /quests/123456789012345678/AA/undelete
```

---

## Channels — `/channels` (`src/routes/channels.ts`)

### `GET /channels`
All channel ids (derived from `data/quests/*.json`, numeric only).
```bash
napi GET /channels
```

### `GET /channels/withquests`
Channel ids that currently have ≥1 quest.
```bash
napi GET /channels/withquests
```

---

## Users — `/users` (`src/routes/users.ts`)

### `GET /users`
List users: `Array<{ id: number, settings: Record<string, unknown> }>`.
```bash
napi GET /users
```

### `GET /users/:userId/settings`
The user's full settings object.
```bash
napi GET /users/42/settings
```

### `PUT /users/:userId/settings`
**Replaces** the whole settings object (body = the object itself).
```bash
napi PUT /users/42/settings '{"theme":"dark","lang":"fr"}'
```

### `GET /users/:userId/settings/:key`
One setting → `{ key, value }`. **404** `{error:"Setting not found"}` if absent.
```bash
napi GET /users/42/settings/theme
```

### `PUT /users/:userId/settings/:key`
Set one setting. Body `{ "value": <anything> }` → returns `{ key, value }`.
```bash
napi PUT /users/42/settings/theme '{"value":"dark"}'
```

### `DELETE /users/:userId/settings/:key`
Delete one setting → `{ key, deleted:true, previousValue }`.
**404** `{error:"Setting not found"}` if absent.
```bash
napi DELETE /users/42/settings/theme
```

---

## Status codes seen
- `200` — success (most routes return JSON; `GET /` is a no-index handler).
- `400` — `POST /quests/:channelId` with missing `createdBy`.
- `404` — quest/setting/list not found (sometimes plain text, sometimes `{error}`).
- `500` — validation throws in lib (e.g. create missing `id`/`title`/`icon`/`players`),
  surfaced by the global `errorHandler` as `"Something broke!"`.

## Verified quirks (found by end-to-end testing)
- **`userId` must be ≥ 2 characters.** `_checkUserId` uses regex `^[a-zA-Z0-9]{2,}$`,
  so `start`/`stop`/`complete` with a single-digit userId (e.g. `/complete/7`)
  return **500**, not 200. Real Discord ids are long, so this only bites tests.
- **`start`/`stop`/`complete` on a missing quest return 500, not 404.** Those lib
  functions `throw` instead of returning `null`, so the route's `if (!quest) 404`
  branch is dead. (`uncomplete`/`delete`/`undelete` correctly return 404.)
- **Soft delete keeps the quest** in `GET /quests/:channelId` (list includes
  deleted quests with `dateDeleted` set) — filtering deleted ones is the caller's job.
- **Every read/write of a channel creates its JSON file** (`_loadChannelDatabase`
  writes an empty `{quests:[]}` if absent), so even a failed `POST` or a
  not-found lookup will materialize `data/quests/<channelId>.json`.
