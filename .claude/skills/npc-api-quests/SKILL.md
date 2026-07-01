---
name: npc-api-quests
description: Hit the www-api quest endpoints (create, list, get, start, stop, complete, uncomplete, soft-delete, undelete a quest in a channel). Use when the user wants to test or query quests over HTTP. Targets local/dev/prod via the shared napi.sh helper.
---

# npc-api-quests

Quest endpoints of the www-api. Use the shared helper (it handles target
selection, JSON pretty-print, status code):

```bash
napi() { bash .claude/skills/npc-api/napi.sh "$@"; }   # add -t local|dev|prod as needed
```

Conventions: `channelId` numeric; `questId` ≥2 alphanumerics, case-insensitive;
`userId` a string (snowflake); dates are ISO; quests use soft delete (`dateDeleted`).

## Routes (`www-api/src/routes/quests.ts`)
- `POST   /quests/:channelId`                          create
- `GET    /quests/:channelId`                          list (404 if none)
- `GET    /quests/:channelId/:questId`                 get one (404 if missing)
- `PUT    /quests/:channelId/:questId/start/:userId`   start
- `PUT    /quests/:channelId/:questId/stop/:userId`    stop
- `PUT    /quests/:channelId/:questId/complete/:userId` complete
- `PUT    /quests/:channelId/:questId/uncomplete`      uncomplete
- `DELETE /quests/:channelId/:questId`                 soft delete
- `PUT    /quests/:channelId/:questId/undelete`        undelete

## Create body (gotcha)
`_checkQuestObject` requires `id, title, description, createdBy, players[].id, icon`
— a missing field throws **500**. The `id` you send is **ignored** (the server
generates `AA`, `AB`, …) but must still be present; pass `"x"`. Missing
`createdBy` returns **400**.

```bash
napi POST /quests/123456789012345678 \
  '{"id":"x","title":"Slay the dragon","description":"Bring its scale","createdBy":42,"icon":"⚔️","players":[{"id":42}],"give":"100 gold"}'

napi GET    /quests/123456789012345678            # list
napi GET    /quests/123456789012345678/AA         # get one
napi PUT    /quests/123456789012345678/AA/start/42
napi PUT    /quests/123456789012345678/AA/complete/42
napi PUT    /quests/123456789012345678/AA/uncomplete
napi DELETE /quests/123456789012345678/AA         # soft delete
napi PUT    /quests/123456789012345678/AA/undelete
```

Full payloads, status codes, and the QuestObject shape:
`.claude/skills/npc-api/REFERENCE.md`. Update/addPlayer/tag exist in the lib but
are **not** HTTP routes.
