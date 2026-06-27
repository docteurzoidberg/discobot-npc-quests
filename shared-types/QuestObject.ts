// NB: ce fichier reste volontairement auto-contenu (pas d'import d'autres
// modules @shared) : les imports croisés entre fichiers shared-types cassent le
// `rootDir: ./src` de bot-quests (TS6059). Les alias d'ids (UserId, QuestId…)
// vivent dans `ids.ts` et s'emploient côté consommateurs (api-client). Ici on
// garde number/string, structurellement identiques à ces alias.

/** Un joueur inscrit sur une quête. */
export interface QuestPlayer {
  id: number;
}

export interface QuestObject {
  id: string;
  title: string;
  description: string;
  icon: string;
  dateCreated?: string; // legacy compatibility (some code references dateCreated)
  dateUpdated?: string;
  dateStarted?: string | null;
  dateCompleted?: string | null;
  dateDeleted?: string | null;
  createdBy?: number | null;
  startedBy?: number | null;
  completedBy?: number | null;
  players: QuestPlayer[];
  private?: boolean;  // private quests aren't listed by other players
  daily?: boolean;    // quest resets daily
  repeat?: boolean;   // quest can be completed multiple times
  tags?: string[];
  give?: string;
  image?: string;
}

/**
 * Champs fournis par le client à la création d'une quête.
 * NB: `id` est actuellement requis par l'API (et un test e2e l'impose), bien que
 * le serveur régénère un id global (`_generateID`). Conserver ce champ tant que
 * la route POST /quests/:channelId n'a pas été assouplie.
 */
export interface QuestCreateInput {
  id: string;
  title: string;
  description: string;
  icon: string;
  createdBy: number;
  players: QuestPlayer[];
  dateCreated?: string;
  give?: string;
  image?: string;
  private?: boolean;
  daily?: boolean;
  repeat?: boolean;
  tags?: string[];
}

/**
 * Champs modifiables via updateQuest (PUT partiel).
 * Partiel de QuestObject : le bot renvoie l'objet quête complet fetché, et les
 * champs de cycle de vie (startedBy, completedBy, dates…) restent gérés par les
 * endpoints dédiés (start/stop/complete/…).
 */
export type QuestUpdateInput = Partial<QuestObject>;

/** Base de données des quêtes d'un channel, en mémoire / en transit. */
export interface ChannelQuestsDb {
  quests: QuestObject[];
}

/** Forme persistée sur disque (un fichier JSON par channel). */
export interface ChannelQuestsFile extends ChannelQuestsDb {
  version: number;
  lastUpdated: string; // ISO string (règle projet : toutes les dates sont des ISO strings)
}
