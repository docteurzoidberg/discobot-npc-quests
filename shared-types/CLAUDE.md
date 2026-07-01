# shared-types — CLAUDE.md

## Rôle
Package interne `npc-quests-shared-types` : interfaces TypeScript partagées entre
tous les sous-projets. Pas de code runtime — uniquement des types.

## Package, pas alias
`shared-types` est un **vrai package** consommé via `node_modules`, comme
`api-client` et `drz-ts-botapplication` :
- Déclaré `link:../shared-types` en **devDependency** des consommateurs (types
  only → aucun impact runtime, ignoré par les installs `--prod`).
- Importé par son nom : `import { ... } from 'npc-quests-shared-types'`
  (tout passe par le barrel `index.ts`).
- Source en **`.ts` uniquement** ; le `dist/` (build `tsc`) est gitignoré.
- Les fichiers **peuvent s'importer entre eux** (`QuestObject.ts` → `./ids`) :
  comme le package se compile dans son propre projet et se consomme via
  `node_modules`, il n'y a plus de contrainte `rootDir` côté bot-quests.

> Avant : alias `@shared/*` → source `.ts`. Les imports croisés cassaient le
> `rootDir: ./src` de bot-quests (TS6059). La conversion en package a levé ça.

## Build & ordre
- `pnpm build` (dans shared-types) → `dist/` (déclarations + js, gitignoré).
- Les consommateurs le buildent en **prebuild** avant leur propre compilation
  (voir `prebuild` dans api-client / www-api / bot-quests).
- Les tests Jest mappent `npc-quests-shared-types` → `index.ts` (source), donc
  ils tournent sans build préalable.

## Types disponibles (tous via `npc-quests-shared-types`)

### Quêtes
```typescript
interface QuestPlayer { id: string }        // = UserId (snowflake)
interface QuestObject {
  id: string;                 // QuestId, généré alphabétiquement (AA, AB, ...)
  title: string; description: string; icon: string;
  dateCreated?: string; dateUpdated?: string;     // ISO strings
  dateStarted?: string | null; dateCompleted?: string | null;
  dateDeleted?: string | null;                    // soft delete
  createdBy?: string | null; startedBy?: string | null; completedBy?: string | null;
  players: QuestPlayer[];
  private?: boolean; daily?: boolean; repeat?: boolean;
  tags?: string[]; give?: string; image?: string;
}
```
- `QuestCreateInput` — payload de création (`id` requis, voir note dans le fichier)
- `QuestUpdateInput` — `Partial<QuestObject>` (PUT partiel)
- `ChannelQuestsDb` — `{ quests: QuestObject[] }` (en mémoire / transit)
- `ChannelQuestsFile` — forme persistée sur disque (`version`, `lastUpdated` ISO, `quests`)

### Utilisateurs
```typescript
interface UserSettings { [key: string]: unknown }
interface User { id: string; settings: UserSettings }   // id = UserId (snowflake)
```

### Identifiants (`ids.ts`) — alias sémantiques
- `Snowflake` / `ChannelId` / `UserId` (string), `QuestId` (string)

### Réponses API (`api.ts`)
- `ErrorResponse` — `{ error: string }`
- `UserSettingEntry` — `{ key: string; value: unknown }`
- `DeleteSettingResult` — `{ key, deleted, previousValue? }`

## Import
```typescript
import { QuestObject, User, UserSettings, ChannelId } from 'npc-quests-shared-types';
```

## Règles
- `userId` est toujours une `string` (snowflake Discord brut)
- Toutes les dates sont des ISO strings
- Soft delete via `dateDeleted` (null = actif, string ISO = supprimé)
