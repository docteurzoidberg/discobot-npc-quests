---
name: npc-api-channels
description: Hit the www-api channel endpoints (list all channel ids, list channels that have quests). Use when the user wants to test or query channels over HTTP. Targets local/dev/prod via the shared napi.sh helper.
---

# npc-api-channels

Channel endpoints of the www-api. Use the shared helper:

```bash
napi() { bash .claude/skills/npc-api/napi.sh "$@"; }   # add -t local|dev|prod as needed
```

Channel ids are derived from `data/quests/*.json` and are numeric only.

## Routes (`www-api/src/routes/channels.ts`)
- `GET /channels`            all channel ids → `string[]`
- `GET /channels/withquests` channel ids that currently have ≥1 quest → `string[]`

```bash
napi GET /channels
napi GET /channels/withquests
```

Full details: `.claude/skills/npc-api/REFERENCE.md`.
