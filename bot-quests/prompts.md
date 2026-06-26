# Prompts for Bot-Quests

## General Guidelines
- Use shared types from `@shared/QuestObject` and `@shared/User`.
- Use `NpcQuestsApiClient` to call the API.

## Commands (examples)
- `/quest create` — title, description, players[], icon
- `/quest start` — questId, userId
- `/quest stop` — questId, userId
- `/quest complete` — questId, userId
- `/quest uncomplete` — questId
- `/quest delete` — questId
- `/quest undelete` — questId
- `/quest list` — channelId
- `/quest get` — channelId, questId

## Notes
- userId is a number everywhere.
- Dates must be ISO strings.
