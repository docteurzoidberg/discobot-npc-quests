---
name: npc-api-users
description: Hit the www-api user endpoints (list users, get/replace a user's settings object, get/set/delete a single setting key). Use when the user wants to test or query users/settings over HTTP. Targets local/dev/prod via the shared napi.sh helper.
---

# npc-api-users

User & settings endpoints of the www-api. Use the shared helper:

```bash
napi() { bash .claude/skills/npc-api/napi.sh "$@"; }   # add -t local|dev|prod as needed
```

Conventions: `userId` is a string (snowflake); settings is a free-form
`Record<string, unknown>`.

## Routes (`www-api/src/routes/users.ts`)
- `GET    /users`                       list users `[{id, settings}]`
- `GET    /users/:userId/settings`      full settings object
- `PUT    /users/:userId/settings`      **replace** whole settings (body = object)
- `GET    /users/:userId/settings/:key` one setting → `{key, value}` (404 if absent)
- `PUT    /users/:userId/settings/:key` set one (body `{value}`) → `{key, value}`
- `DELETE /users/:userId/settings/:key` delete one → `{key, deleted, previousValue}` (404 if absent)

```bash
napi GET    /users
napi GET    /users/42/settings
napi PUT    /users/42/settings '{"theme":"dark","lang":"fr"}'   # replaces everything
napi GET    /users/42/settings/theme
napi PUT    /users/42/settings/theme '{"value":"dark"}'         # body is {value:...}
napi DELETE /users/42/settings/theme
```

Note: `PUT /users/:userId/settings` overwrites the entire object — to change one
key without losing the rest, use the per-key `PUT .../settings/:key`.

Full details: `.claude/skills/npc-api/REFERENCE.md`.
