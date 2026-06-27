# WWW-API endpoints guide

This document reflects the current www-api routes and expected payloads. Types refer to the shared package `npc-quests-shared-types` (folder `shared-types/`), notably `QuestObject`.

General
- userId is a number (Discord user id cast to number where applicable)
- Dates in JSON are ISO strings
- Quests use soft delete via `dateDeleted` and can be undeleted
- Error responses use the shared `ErrorResponse` shape: `{ "error": string }` (JSON)
  - Domain errors carry a status: invalid id → 400, not found → 404; unexpected → 500 (`{ "error": "Something broke!" }`)

Quests
- Create quest
  - POST /quests/:channelId
  - Body (subset of `QuestCreateInput`; the server regenerates a global `id`):
    {
      "id": "string",          // required by the route/validation (a test enforces it)
      "title": "string",
      "description": "string",
      "createdBy": number,     // flat field (not a nested `created` object)
      "dateCreated": "string?",// ISO; defaults to now if omitted
      "players": [ { "id": number } ],
      "give": "string?",
      "image": "string?",
      "icon": "string"
    }
  - Field validation lives in the lib (`_checkQuestObject`); a malformed body → 400.

- Get quest
  - GET /quests/:channelId/:questId
  - 404 `{ "error": "Quest not found" }` if absent

- List quests
  - GET /quests/:channelId
  - If none found, returns 404 `{ "error": "No quests found" }` (api-client maps that to an empty array)

- Delete (soft)
  - DELETE /quests/:channelId/:questId

- Undelete
  - PUT /quests/:channelId/:questId/undelete

Quest actions
- Start quest
  - PUT /quests/:channelId/:questId/start/:userId

- Stop quest
  - PUT /quests/:channelId/:questId/stop/:userId

- Complete quest
  - PUT /quests/:channelId/:questId/complete/:userId

- Uncomplete quest
  - PUT /quests/:channelId/:questId/uncomplete

Channels
- List all channel ids
  - GET /channels

- List channels with quests
  - GET /channels/withquests

Users
- List users
  - GET /users
  - Response: Array<{ id: number, settings: Record<string, unknown> }>

- Get user settings
  - GET /users/:userId/settings

- Set user settings (replace)
  - PUT /users/:userId/settings
  - Body: Record<string, unknown>

- Get a single setting
  - GET /users/:userId/settings/:key
  - 200 `{ key, value }` | 404 `{ "error": "Setting not found" }`

- Set a single setting
  - PUT /users/:userId/settings/:key
  - Body: `{ "value": unknown }` → 200 `{ key, value }`

- Delete a single setting
  - DELETE /users/:userId/settings/:key
  - 200 `{ key, deleted: true, previousValue }` | 404 `{ "error": "Setting not found" }`

⚠️ Exposed by the client / used by the bot, but NOT currently wired as routes
The lib functions exist in `src/lib/quests.ts`, but no route binds them yet — calling
these via `NpcQuestsApiClient` currently 404s. To re-enable, register the routes:
- Update quest        — PUT /quests/:channelId/:questId        body `{ "quest": Partial<QuestObject> }`  → `updateChannelQuest`
- Add player          — PUT /quests/:channelId/:questId/addplayer/:userId                                 → `addPlayerToQuest`
- Remove player       — DELETE /quests/:channelId/:questId/removeplayer/:userId                            → `removePlayerFromQuest`
- Add tag             — POST /quests/:channelId/:questId/tag    body `{ "tag": string }` (1-20, a-zA-Z0-9) → `addTagToChannelQuest`
- Remove tag          — DELETE /quests/:channelId/:questId/tag  body `{ "tag": string }`                   → `removeTagFromChannelQuest`
- Reset daily (all)   — POST /quests/reset                                                                 → `resetDailyQuests`
- Reset daily (chan.) — POST /quests/:channelId/reset                                                      → `resetChannelDailyQuests`

Notes
- The `NpcQuestsApiClient` mirrors these endpoints. Prefer using it for tests and integrations instead of hand-rolled fetch calls.
