# Prompts for API Client

General
- Use `NpcQuestsApiClient` for all API calls.
- Provide `baseUrl` and optionally `fetchImpl` (Node.js).
- Types come from the `npc-quests-shared-types` package (`import { QuestObject, User } from 'npc-quests-shared-types'`).

Examples
- Instantiate client
  - `const client = new NpcQuestsApiClient({ baseUrl: 'http://localhost:5000' });`
- Create quest
  - `client.createQuest(channelId, { id, title, description, createdBy, dateCreated, players: [{ id }], icon });`
- List quests
  - `client.listQuests(channelId)`
- Users
  - `client.listUsers()`
  - `client.getUserSettings(userId)`
  - `client.setUserSettings(userId, settings)`
