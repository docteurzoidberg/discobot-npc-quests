import fs from 'fs';
import path from 'path';

const DATA_PATH = process.env.DATA_PATH || './data';
const USERS_DIR = path.join(DATA_PATH, 'users');
const LEGACY_USERS_FILE = path.join(DATA_PATH, 'users.json');

interface UserSettings { [key: string]: unknown }
export interface User { id: number; settings: UserSettings }

let migrationDone = false;

function ensureUsersDir(): void {
  if (!fs.existsSync(USERS_DIR)) {
    fs.mkdirSync(USERS_DIR, { recursive: true });
  }
}

function migrateLegacyIfNeeded(): void {
  if (migrationDone) return;
  migrationDone = true;
  ensureUsersDir();
  if (!fs.existsSync(LEGACY_USERS_FILE)) return;
  try {
    const raw = fs.readFileSync(LEGACY_USERS_FILE, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const entry of parsed) {
        if (!entry || typeof entry !== 'object') continue;
        const { id, settings } = entry as { id?: unknown; settings?: unknown };
        if (typeof id !== 'number') continue;
        const userFile = path.join(USERS_DIR, `${id}.json`);
        if (!fs.existsSync(userFile)) {
          const userObj: User = { id, settings: (settings && typeof settings === 'object') ? settings as UserSettings : {} };
          fs.writeFileSync(userFile, JSON.stringify(userObj, null, 2));
        }
      }
      // Optionally keep legacy file as backup; could delete or rename
      fs.renameSync(LEGACY_USERS_FILE, LEGACY_USERS_FILE + '.migrated');
    }
  } catch (err) {
    // silent fail to avoid crashing API startup
  }
}

function readUserFile(userId: number): User | null {
  migrateLegacyIfNeeded();
  const userFile = path.join(USERS_DIR, `${userId}.json`);
  if (!fs.existsSync(userFile)) return null;
  try {
    const raw = fs.readFileSync(userFile, 'utf-8');
    const data = JSON.parse(raw);
    if (data && typeof data === 'object' && typeof data.id === 'number') {
      return { id: data.id, settings: data.settings && typeof data.settings === 'object' ? data.settings : {} };
    }
  } catch {
    return null;
  }
  return null;
}

function writeUserFile(user: User): void {
  migrateLegacyIfNeeded();
  const userFile = path.join(USERS_DIR, `${user.id}.json`);
  fs.writeFileSync(userFile, JSON.stringify(user, null, 2));
}

export const getUserIds = async (): Promise<number[]> => {
  migrateLegacyIfNeeded();
  ensureUsersDir();
  const files = fs.readdirSync(USERS_DIR).filter(f => f.endsWith('.json'));
  return files
    .map(f => parseInt(f.replace('.json', ''), 10))
    .filter(id => !Number.isNaN(id));
};

export const getUsers = async (): Promise<User[]> => {
  const ids = await getUserIds();
  return ids
    .map(id => readUserFile(id))
    .filter((u): u is User => !!u);
};

export const getUserSettings = async (userId: number): Promise<UserSettings | null> => {
  const user = readUserFile(userId);
  return user ? user.settings : null;
};

export const setUserSettings = async (userId: number, settings: UserSettings): Promise<UserSettings> => {
  const user = readUserFile(userId) || { id: userId, settings: {} };
  user.settings = settings;
  writeUserFile(user);
  return user.settings;
};

// Single key operations
export const getUserSetting = async (userId: number, key: string): Promise<unknown> => {
  const settings = await getUserSettings(userId);
  if (!settings) return undefined;
  return settings[key];
};

export const setUserSetting = async (userId: number, key: string, value: unknown): Promise<unknown> => {
  const user = readUserFile(userId) || { id: userId, settings: {} };
  user.settings[key] = value;
  writeUserFile(user);
  return user.settings[key];
};

export const deleteUserSetting = async (userId: number, key: string): Promise<{ deleted: boolean; previousValue?: unknown }> => {
  const user = readUserFile(userId);
  if (!user) return { deleted: false };
  if (!(key in user.settings)) return { deleted: false };
  const previousValue = user.settings[key];
  delete user.settings[key];
  writeUserFile(user);
  return { deleted: true, previousValue };
};
