# WWW-API (internal)

Express API for NPC quests.

- File-based storage under DATA_PATH
- Channels store quests in DATA_PATH/quests/{channelId}.json
- Users store settings in DATA_PATH/users/{userId}.json
- Soft delete for quests (supports undelete)
- App logs are disabled during tests

## Endpoints
See `prompts.md` for an overview.

## Run locally
- pnpm i
- pnpm start

ENV:
- DATA_PATH: data folder (default ./data)
- API_PORT: default 5000

## Tests
- pnpm test
(Tests spin up the app on ephemeral ports and use the shared api-client.)
