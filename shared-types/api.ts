// Formes de réponse de www-api partagées entre l'API, le client et les tests.
// (Les entités QuestObject / User vivent dans leurs propres fichiers.)

/** Corps d'erreur JSON renvoyé par l'API (ex: 404 sur une setting absente). */
export interface ErrorResponse {
  error: string;
}

/** Réponse d'une lecture/écriture de setting par clé. */
export interface UserSettingEntry {
  key: string;
  value: unknown;
}

/** Réponse de suppression d'une setting par clé. */
export interface DeleteSettingResult {
  key: string;
  deleted: boolean;
  previousValue?: unknown;
}
