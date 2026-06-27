import type { UserId, QuestId } from './ids';

/** Un joueur inscrit sur une quête. */
export interface QuestPlayer {
  id: UserId;
}

export interface QuestObject {
  id: QuestId;
  title: string;
  description: string;
  icon: string;
  dateCreated?: string; // legacy compatibility (some code references dateCreated)
  dateUpdated?: string;
  dateStarted?: string | null;
  dateCompleted?: string | null;
  dateDeleted?: string | null;
  createdBy?: UserId | null;
  startedBy?: UserId | null;
  completedBy?: UserId | null;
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
  id: QuestId;
  title: string;
  description: string;
  icon: string;
  createdBy: UserId;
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
