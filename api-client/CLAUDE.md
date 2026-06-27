# api-client — CLAUDE.md

## Rôle
Client fetch typé (TypeScript) pour `www-api`.
Utilisé par `bot-quests`, les tests e2e, et tout futur frontend.

## Stack
- TypeScript 6, pnpm, Jest + ts-jest

## Export principal
```typescript
import { NpcQuestsApiClient } from 'npc-quests-api-client';

const client = new NpcQuestsApiClient({
  baseUrl: 'http://localhost:5000',
  fetchImpl: require('node-fetch'), // Node.js < 18 seulement
});
```

## API disponible
```typescript
// Quêtes
client.createQuest(channelId, quest)
client.getQuest(channelId, questId)
client.listQuests(channelId)             // retourne [] si 404
client.updateQuest(channelId, questId, partial)
client.deleteQuest(channelId, questId)   // soft delete
client.undeleteQuest(channelId, questId)
client.startQuest(channelId, questId, userId)
client.stopQuest(channelId, questId, userId)
client.completeQuest(channelId, questId, userId)
client.uncompleteQuest(channelId, questId)
client.addPlayer(channelId, questId, userId)
client.removePlayer(channelId, questId, userId)
client.addTag(channelId, questId, tag)
client.removeTag(channelId, questId, tag)
client.resetDailyQuests()
client.resetDailyQuestsInChannel(channelId)

// Channels
client.listChannels()
client.listChannelsWithQuests()

// Users
client.listUsers()
client.getUserSettings(userId)
client.setUserSettings(userId, settings)
client.getUserSetting(userId, key)
client.setUserSetting(userId, key, value)
client.deleteUserSetting(userId, key)
```

## Commandes
```bash
pnpm install
pnpm build          # compile vers dist/
pnpm test           # tests
```

## Types
Tous les types viennent du package `npc-quests-shared-types` (`link:../shared-types`, devDep),
importés par leur nom : `import { QuestObject, User } from 'npc-quests-shared-types'`.
