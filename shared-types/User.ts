// Auto-contenu volontairement (voir note dans QuestObject.ts) : `id` est un
// number, équivalent structurel de l'alias UserId de `ids.ts`.

export interface UserSettings {
  [key: string]: unknown;
}

export interface User {
  id: number;
  settings: UserSettings;
}
