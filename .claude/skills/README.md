# Skills npc-api — guide utilisateur

Quatre skills pour **interroger et tester l'API `www-api`** (quêtes, channels, users)
sans écrire de `curl` à la main, en local, sur le conteneur docker dev, ou en prod.

| Skill | Couvre |
|-------|--------|
| `npc-api` | Hub : le helper `napi.sh`, la config des cibles, la référence complète des endpoints |
| `npc-api-quests` | Quêtes : create / list / get / start / stop / complete / uncomplete / delete / undelete |
| `npc-api-users` | Users & settings : objet complet + par clé (get/set/delete) |
| `npc-api-channels` | Channels : liste des ids, channels avec quêtes |

---

## 2 façons de s'en servir

### 1. En langage naturel, dans Claude Code (le plus simple)

Les skills se déclenchent tout seuls selon ta demande. Tu décris ce que tu veux,
Claude choisit le bon skill et lance les appels via `napi.sh`. Exemples :

> « liste les channels qui ont des quêtes »
> « crée une quête de test dans le channel 123456789012345678 et complète‑la »
> « montre les settings du user 42 sur la cible dev »
> « teste tous les endpoints quêtes et vérifie la cohérence »

Tu peux aussi forcer un skill en tapant son nom : `/npc-api`, `/npc-api-quests`, etc.

### 2. En direct dans un terminal (sans Claude)

Le cœur des skills est un script `curl` autonome :

```bash
.claude/skills/npc-api/napi.sh [-t local|dev|prod] <METHODE> <CHEMIN> [JSON]
```

- `<METHODE>` : `GET | POST | PUT | DELETE`
- `<CHEMIN>` : commence par `/` (ex. `/quests/123456789012345678`)
- `[JSON]` : corps JSON brut, uniquement pour POST/PUT/DELETE
- Sortie : JSON formaté (via `jq` si présent) + ligne d'état `→ [cible] HTTP 200 (…)`

Astuce — un alias court pour la session :
```bash
napi() { bash .claude/skills/npc-api/napi.sh "$@"; }
napi GET /channels
napi -t dev GET /users
```

---

## Choisir la cible (local / dev / prod)

Configuré dans [`npc-api/targets.env`](npc-api/targets.env).

| Cible | URL par défaut | Quoi |
|-------|----------------|------|
| `local` | `http://localhost:5000` | API lancée en ts-node (`cd www-api && pnpm start`) |
| `dev` | `http://localhost:5000` | conteneur `docker-compose.dev` (port mappé `5000:5000`) |
| `prod` | *(à configurer)* | l'API de production |

Ordre de priorité (le premier qui s'applique gagne) :
1. `API_URL=...` → override ponctuel, ignore les cibles
2. `-t TARGET` (ou variable `NAPI_TARGET`)
3. `NAPI_DEFAULT_TARGET` dans `targets.env` (actuellement `local`)

Exemples :
```bash
napi -t dev  GET /channels                 # conteneur dev
napi -t prod GET /users                     # prod (une fois configurée)
API_URL=http://localhost:5001 napi GET /channels   # override ponctuel
```

**Activer la prod** : édite `npc-api/targets.env`, mets
`NAPI_URL_PROD="https://ton-api…"`, puis (optionnel) bascule
`NAPI_DEFAULT_TARGET="prod"` pour en faire le défaut.

---

## Exemples par domaine

### Channels
```bash
napi GET /channels                 # tous les ids de channel
napi GET /channels/withquests      # channels ayant au moins 1 quête
```

### Quêtes
```bash
# Créer (id envoyé ignoré mais OBLIGATOIRE ; createdBy/icon/players requis)
napi POST /quests/123456789012345678 \
  '{"id":"x","title":"Tuer le dragon","description":"Rapporter une écaille","createdBy":42,"icon":"⚔️","players":[{"id":42}],"give":"100 or"}'

napi GET    /quests/123456789012345678            # lister
napi GET    /quests/123456789012345678/AA         # une quête
napi PUT    /quests/123456789012345678/AA/start/42
napi PUT    /quests/123456789012345678/AA/complete/42
napi PUT    /quests/123456789012345678/AA/uncomplete
napi DELETE /quests/123456789012345678/AA         # suppression douce
napi PUT    /quests/123456789012345678/AA/undelete
```

### Users & settings
```bash
napi GET    /users
napi GET    /users/42/settings
napi PUT    /users/42/settings '{"theme":"dark","lang":"fr"}'   # remplace TOUT l'objet
napi PUT    /users/42/settings/theme '{"value":"dark"}'         # une seule clé
napi GET    /users/42/settings/theme
napi DELETE /users/42/settings/theme
```

---

## Bon à savoir (pièges réels, vérifiés)

- `channelId` doit être **numérique** ; `questId` ≥ 2 caractères alphanumériques
  (insensible à la casse) ; `userId` est toujours une **string** (snowflake) et doit faire **≥ 2 caractères**
  (un userId à 1 chiffre fait échouer start/stop/complete en 500).
- `POST /quests/:channelId` : le champ `id` est **ignoré** (l'API génère `AA`, `AB`…)
  mais doit quand même être présent, sinon **500**. `createdBy`, `icon`, `players` requis.
- Suppression **douce** : `DELETE` pose `dateDeleted` mais garde la quête dans la liste.
- `start`/`stop`/`complete` sur une quête inexistante renvoient **500** (pas 404).
- `PUT /users/:id/settings` **remplace** tout l'objet ; pour modifier une seule clé,
  utilise `PUT /users/:id/settings/:key`.

Référence complète des endpoints, payloads et codes d'erreur :
[`npc-api/REFERENCE.md`](npc-api/REFERENCE.md).
