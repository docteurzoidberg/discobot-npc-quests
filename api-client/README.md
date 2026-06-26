# npc-quests-api-client

TypeScript client for the internal NPC Quests WWW-API.

- Uses the global fetch by default (Node 18+). Pass `fetchImpl` in options to customize.
- Types refer to shared `QuestObject` in `shared-types/`.

Install
- In this monorepo, depend on the package via workspace linking (see packages that already do `"npc-quests-api-client": "link:../api-client"`).

Quick start
```ts
import { NpcQuestsApiClient } from 'npc-quests-api-client';

const client = new NpcQuestsApiClient({ baseUrl: 'http://localhost:5000' });

// List quests in a channel
const quests = await client.listQuests('123456789012345678');

// Create a quest
await client.createQuest('123456789012345678', {
  title: 'Title',
  description: 'Desc',
  createdBy: 169141120339673088,
  dateCreated: new Date().toISOString(),
  players: [{ id: 169141120339673088 }],
  icon: 'https://example/icon.png',
});
```

API
- Daily resets
  - resetDailyQuests()
    - Trigger a global reset operation across all channels (server-side policy).
    - Example:
      ```ts
      await client.resetDailyQuests();
      ```
  - resetDailyQuestsInChannel(channelId)
    - Reset daily quests for a single channel.
    - Example:
      ```ts
      await client.resetDailyQuestsInChannel('123456789012345678');
      ```

- Quests
  - createQuest(channelId, quest)
    - Create a quest. Server assigns a unique id.
    - Example:
      ```ts
      const created = await client.createQuest('123', {
        title: 'Title',
        description: 'Desc',
  createdBy: 169141120339673088,
  dateCreated: new Date().toISOString(),
        players: [{ id: 169141120339673088 }],
        icon: 'https://example/icon.png',
      });
      console.log(created.id);
      ```
  - getQuest(channelId, questId)
    - Fetch a quest by id.
    - Example:
      ```ts
      const quest = await client.getQuest('123', 'AB');
      ```
  - listQuests(channelId)
    - List quests for a channel. Returns [] if none.
    - Example:
      ```ts
      const quests = await client.listQuests('123');
      ```
  - updateQuest(channelId, questId, quest)
    - Partially update a quest. Provide only fields to change.
    - Example:
      ```ts
      const updated = await client.updateQuest('123', 'AB', { title: 'New title' });
      ```
  - deleteQuest(channelId, questId)
    - Soft-delete a quest (sets dateDeleted).
    - Example:
      ```ts
      await client.deleteQuest('123', 'AB');
      ```
  - undeleteQuest(channelId, questId)
    - Clear soft-delete marker.
    - Example:
      ```ts
      await client.undeleteQuest('123', 'AB');
      ```

- Quest actions
  - startQuest(channelId, questId, userId)
    - Mark quest as started by user.
    - Example:
      ```ts
      await client.startQuest('123', 'AB', 169141120339673088);
      ```
  - stopQuest(channelId, questId, userId)
    - Clear started state.
    - Example:
      ```ts
      await client.stopQuest('123', 'AB', 169141120339673088);
      ```
  - completeQuest(channelId, questId, userId)
    - Mark quest as completed by user.
    - Example:
      ```ts
      await client.completeQuest('123', 'AB', 169141120339673088);
      ```
  - uncompleteQuest(channelId, questId)
    - Clear completion.
    - Example:
      ```ts
      await client.uncompleteQuest('123', 'AB');
      ```

- Players
  - addPlayer(channelId, questId, userId)
    - Add a user to quest participants.
    - Example:
      ```ts
      await client.addPlayer('123', 'AB', 169141120339673088);
      ```
  - removePlayer(channelId, questId, userId)
    - Remove a user from participants.
    - Example:
      ```ts
      await client.removePlayer('123', 'AB', 169141120339673088);
      ```

- Tags
  - addTag(channelId, questId, tag)
    - Add a lowercase alphanumeric tag (1-20 chars).
    - Example:
      ```ts
      await client.addTag('123', 'AB', 'daily');
      ```
  - removeTag(channelId, questId, tag)
    - Remove a tag.
    - Example:
      ```ts
      await client.removeTag('123', 'AB', 'daily');
      ```

- Channels
  - listChannels()
    - Return all channel ids with stored data files.
    - Example:
      ```ts
      const channels = await client.listChannels();
      ```
  - listChannelsWithQuests()
    - Channel ids that currently have at least one quest.
    - Example:
      ```ts
      const channels = await client.listChannelsWithQuests();
      ```

- Users
  - listUsers()
    - Return aggregated users with settings.
    - Example:
      ```ts
      const users = await client.listUsers();
      ```
  - getUserSettings(userId)
    - Get user settings or null if none.
    - Example:
      ```ts
      const settings = await client.getUserSettings(169141120339673088);
      ```
  - setUserSettings(userId, settings)
    - Upsert settings object.
    - Example:
      ```ts
      await client.setUserSettings(169141120339673088, { ANNOUNCE_CREATE: true });
      ```

Options
```ts
new NpcQuestsApiClient({
  baseUrl: 'http://localhost:5000',
  headers: { 'Content-Type': 'application/json' },
  fetchImpl: fetch, // optional custom implementation
});
```

Development
- Build: pnpm -w -F api-client build
- Test: pnpm -w -F api-client test
