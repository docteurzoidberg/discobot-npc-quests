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
  players: { id: number }[];
  private?: boolean;  // private quests aren't listed by other players
  daily?: boolean;    // quest resets daily
  repeat?: boolean;   // quest can be completed multiple times
  tags?: string[];
  give?: string;
  image?: string;
}
