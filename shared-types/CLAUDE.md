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
