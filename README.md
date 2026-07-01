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

This repo provides a development compose file: `docker-compose.dev.yml`. It defines two
services: `api` (Express, exposed on `5000`) and `bot` (Discord bot, reaches the API at
`http://api:5000` — overridden automatically inside the compose network).

1) Environment files
- Bot: copy `bot-quests/.env.sample` to `bot-quests/.env.dev` and fill in the required
  values (Discord bot token, client ID, guild ID, version, etc.). The `bot` service loads
  `.env.dev` (not `.env`). No need to set `API_URL` — the compose file overrides it to
  `http://api:5000`.
- API: ensure `www-api/.env` exists with at least `DATA_PATH=./data`.

2) Vendor the external bot library (required before building the bot image)
- The bot depends on `drz-ts-botapplication`, which lives outside the build context.
  Vendor its prebuilt `dist` first, otherwise the `bot` image build fails:
  ```zsh
  (cd bot-quests && pnpm vendor:deps)
  ```

3) Adjust volumes/ports if needed
- Review `docker-compose.dev.yml`. API data is persisted to the host via
  `./www-api/data:/workspace/www-api/data`; update volumes or ports to match your setup.

4) Start services and tail logs
- Use the development compose file to build, start, and follow the containers.

### Sample commands (zsh)

```zsh
# From repo root

# One-time (and after updating drz-ts-botapplication): vendor its prebuilt dist
(cd bot-quests && pnpm vendor:deps)

# Build and start (dev compose)
docker compose -f docker-compose.dev.yml up -d --build

# View logs (all services, or a single one)
docker compose -f docker-compose.dev.yml logs -f
docker compose -f docker-compose.dev.yml logs -f bot

# Restart the API service only (service name is `api`)
docker compose -f docker-compose.dev.yml restart api

# Stop and remove containers
docker compose -f docker-compose.dev.yml down
```

## Notes

- A future Nuxt 3 frontend can consume the API via the shared `api-client`.
- Tests for www-api use the `api-client` to exercise endpoints end-to-end.
