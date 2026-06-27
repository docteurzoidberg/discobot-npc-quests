# shared-types — CLAUDE.md

## Rôle
Interfaces TypeScript partagées entre tous les sous-projets.
Pas de code runtime — uniquement des types.

## Types disponibles

### QuestObject (`@shared/QuestObject`)
```typescript
interface QuestObject {
  id: string;           // généré alphabétiquement (AA, AB, ...)
  title: string;
  description: string;
  icon: string;
  dateCreated?: string;       // ISO string
  dateUpdated?: string;       // ISO string
  dateStarted?: string | null;
  dateCompleted?: string | null;
  dateDeleted?: string | null; // soft delete
  createdBy?: number | null;   // Discord userId
  startedBy?: number | null;
  completedBy?: number | null;
  players: { id: number }[];
  private?: boolean;
  daily?: boolean;
  repeat?: boolean;
  tags?: string[];
  give?: string;
  image?: string;
}
```

### User + UserSettings (`@shared/User`)
```typescript
interface UserSettings { [key: string]: unknown }
interface User {
  id: number;           // Discord userId
  settings: UserSettings;
}
```

## Import
```typescript
import { QuestObject } from '@shared/QuestObject';
import { User, UserSettings } from '@shared/User';
```
L'alias `@shared/*` est configuré dans chaque `tsconfig.json` → `../shared-types/*`.

## Règles
- `userId` est toujours un `number`
- Toutes les dates sont des ISO strings
- Soft delete via `dateDeleted` (null = actif, string ISO = supprimé)
- **Les fichiers shared-types ne s'importent PAS entre eux** : un import croisé
  (ex: `QuestObject.ts` → `@shared/ids`) tire un second fichier hors du
  `rootDir: ./src` de `bot-quests` et casse son build (TS6059). Chaque fichier
  reste auto-contenu ; les alias d'`ids.ts` s'emploient côté consommateurs.

## Autres types (`@shared/QuestObject`, `@shared/ids`, `@shared/api`)

### Quêtes (`@shared/QuestObject`)
- `QuestPlayer` — `{ id: number }` (joueur sur une quête)
- `QuestCreateInput` — payload de création (`id` requis, voir note dans le fichier)
- `QuestUpdateInput` — `Partial<QuestObject>` (PUT partiel)
- `ChannelQuestsDb` — `{ quests: QuestObject[] }` (en mémoire / transit)
- `ChannelQuestsFile` — forme persistée sur disque (`version`, `lastUpdated` ISO, `quests`)

### Identifiants (`@shared/ids`) — alias sémantiques
- `Snowflake` / `ChannelId` (string), `UserId` (number), `QuestId` (string)

### Réponses API (`@shared/api`)
- `ErrorResponse` — `{ error: string }`
- `UserSettingEntry` — `{ key: string; value: unknown }`
- `DeleteSettingResult` — `{ key, deleted, previousValue? }`

> **`.ts` uniquement** — aucun artefact `.js` / `.d.ts` n'est commité ni généré.
> Tous les consommateurs résolvent `@shared/*` vers la source `.ts` (alias
> `paths` dans chaque `tsconfig.json` + `moduleNameMapper` Jest) ; les imports de
> types sont erasés à la compilation, donc rien n'est requis au runtime.
