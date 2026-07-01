// Identifiants du domaine — alias sémantiques pour documenter l'intention.
// Ce sont de simples alias (aucun coût runtime, structurellement compatibles
// avec string/number) : ils rendent les signatures lisibles sans rien casser.

/** ID Discord brut (snowflake) tel que reçu de Discord. */
export type Snowflake = string;

/** ID de channel Discord (snowflake). */
export type ChannelId = Snowflake;

/**
 * ID utilisateur = snowflake Discord, conservé en **string**.
 * Un snowflake (~1.7e17) dépasse Number.MAX_SAFE_INTEGER (9.007e15) : le caster
 * en number corrompt les derniers chiffres. On le garde donc tel que reçu.
 */
export type UserId = Snowflake;

/** ID de quête — généré alphabétiquement (AA, AB, …). */
export type QuestId = string;
