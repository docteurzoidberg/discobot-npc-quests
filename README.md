## Docker (production & dev env files)

Create `.env.dev` and `.env.prod` in `bot-quests/` (and `.env.prod` in `www-api/`) based on the provided `.env.sample`.

Example run (production-like):

```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d api bot
```

For a dev bot container with hot rebuilds, use:

```bash
docker compose -f docker-compose.prod.yml up -d bot-dev
```

Ensure sensitive tokens (DISCORD_TOKEN, OPENAI_API_KEY, etc.) are only in your local `.env.*` files; they are not copied into the images (env_file mounts them at runtime).

# npc-quests

Monorepo for the NPC Quests system: a private API, a Discord bot, a typed API client, and shared types.

## Folders

- api-client — Typed fetch client used by the bot, tests, and future frontend.
- bot-quests — Discord bot that consumes the www-api via api-client.
- www-api — Private Express API (file-based storage under `www-api/data`).
- shared-types — Shared TypeScript types across packages.

See each package README for details:
- api-client/README.md
- bot-quests/README.md
- www-api/README.md

## Docker (dev)

This repo provides a development compose file: `docker-compose.dev.yml`.

1) Environment for the bot
- Copy `bot-quests/.env.sample` to `bot-quests/.env` and fill in required values (Discord bot token, client ID, guild ID, version, etc.).

2) Adjust volumes/ports if needed
- Review `docker-compose.dev.yml` and update volumes (e.g., API `/data`) or ports to match your setup.

3) Start services
- Use the development compose file to build and start containers.

4) Logs
- Tail container logs using the same compose file.

### Sample commands (zsh)

```zsh
# From repo root

# Build and start (dev compose)
docker compose -f docker-compose.dev.yml up -d --build

# View logs
docker compose -f docker-compose.dev.yml logs -f

# Restart API service only
docker compose -f docker-compose.dev.yml restart www-api

# Stop and remove containers
docker compose -f docker-compose.dev.yml down
```

## Notes

- A future Nuxt 3 frontend can consume the API via the shared `api-client`.
- Tests for www-api use the `api-client` to exercise endpoints end-to-end.
