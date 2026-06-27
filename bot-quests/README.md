# Bot-Quests

Discord bot that uses the internal WWW-API via the shared api-client.

## Dev
- pnpm i
- Configure .env (token, client id, guild id, etc.)
- pnpm start (dev) or build and run with Docker

## Types and client
- Import shared types from the `npc-quests-shared-types` package (`import { QuestObject } from 'npc-quests-shared-types'`)
- Use `NpcQuestsApiClient` for API calls

## Commands (examples)
- /quest create — title, description, players[], icon
- /quest start|stop|complete|uncomplete — questId, userId
- /quest delete|undelete — questId
- /quest list — channelId
- /quest get — channelId, questId
