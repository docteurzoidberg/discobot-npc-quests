# WWW-API endpoints guide

This document reflects the current www-api routes and expected payloads. Types refer to shared types in `shared-types/`, notably `QuestObject`.

General
- userId is a number (Discord user id cast to number where applicable)
- Dates in JSON are ISO strings
- Quests use soft delete via `dateDeleted` and can be undeleted

Quests
- Create quest
  - POST /quests/:channelId
  - Body (subset of QuestObject):
    {
      "title": "string",
      "description": "string",
      "created": { "by": number, "date": string },
      "players": [ { "id": number } ],
      "give": "string?",
      "image": "string?",
      "icon": "string"
    }

- Get quest
  - GET /quests/:channelId/:questId

- List quests
  - GET /quests/:channelId
  - If none found, returns 404 (api-client maps that to empty array)

- Update quest
  - PUT /quests/:channelId/:questId
  - Body: { "quest": Partial<QuestObject> }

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

Players
- Add player to quest
  - PUT /quests/:channelId/:questId/addplayer/:userId

- Remove player from quest
  - DELETE /quests/:channelId/:questId/removeplayer/:userId

Tags
- Add tag to quest
  - POST /quests/:channelId/:questId/tag
  - Body: { "tag": string }  // 1-20 chars, a-zA-Z0-9 only

- Remove tag from quest
  - DELETE /quests/:channelId/:questId/tag
  - Body: { "tag": string }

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

- Set user settings
  - PUT /users/:userId/settings
  - Body: Record<string, unknown>

Notes
- The `NpcQuestsApiClient` mirrors these endpoints. Prefer using it for tests and integrations instead of hand-rolled fetch calls.
