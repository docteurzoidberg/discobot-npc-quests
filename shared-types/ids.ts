// Identifiants du domaine — alias sémantiques pour documenter l'intention.
// Ce sont de simples alias (aucun coût runtime, structurellement compatibles
// avec string/number) : ils rendent les signatures lisibles sans rien casser.

/** ID Discord brut (snowflake) tel que reçu de Discord. */
export type Snowflake = string;

/** ID de channel Discord (snowflake). */
export type ChannelId = Snowflake;

/** ID utilisateur — snowflake Discord casté en number (règle projet). */
export type UserId = number;

/** ID de quête — généré alphabétiquement (AA, AB, …). */
export type QuestId = string;
