export interface QuestObject {
    id: string;
    title: string;
    description: string;
    icon: string;
    dateCreated?: string;
    dateUpdated?: string;
    dateStarted?: string | null;
    dateCompleted?: string | null;
    dateDeleted?: string | null;
    createdBy?: number | null;
    startedBy?: number | null;
    completedBy?: number | null;
    players: {
        id: number;
    }[];
    private?: boolean;
    daily?: boolean;
    repeat?: boolean;
    tags?: string[];
    give?: string;
    image?: string;
}
