export interface UserSettings {
    [key: string]: unknown;
}
export interface User {
    id: number;
    settings: UserSettings;
}
