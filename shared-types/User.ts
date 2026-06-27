import type { UserId } from './ids';

export interface UserSettings {
  [key: string]: unknown;
}

export interface User {
  id: UserId;
  settings: UserSettings;
}
