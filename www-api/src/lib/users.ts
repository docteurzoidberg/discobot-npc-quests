import fs from 'fs';
import path from 'path';
import type { User, UserSettings } from 'npc-quests-shared-types';

// Resolve paths lazily so they honor DATA_PATH even when this module is imported
// before the env is loaded (dotenv runs in index.ts).
const dataPath = (): string => process.env.DATA_PATH || './data';
const usersDir = (): string => path.join(dataPath(), 'users');
const legacyUsersFile = (): string => path.join(dataPath(), 'users.json');

let migrationDone = false;

async function ensureUsersDir(): Promise<void> {
  await fs.promises.mkdir(usersDir(), { recursive: true });
}

async function migrateLegacyIfNeeded(): Promise<void> {
  if (migrationDone) return;
  migrationDone = true;
  await ensureUsersDir();
  const legacyFile = legacyUsersFile();
  if (!fs.existsSync(legacyFile)) return;
  try {
    const raw = await fs.promises.readFile(legacyFile, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const entry of parsed) {
        if (!entry || typeof entry !== 'object') continue;
        const { id, settings } = entry as { id?: unknown; settings?: unknown };
        if (id == null) continue;
        const uid = String(id);
        const userFile = path.join(usersDir(), `${uid}.json`);
        if (!fs.existsSync(userFile)) {
          const userObj: User = { id: uid, settings: (settings && typeof settings === 'object') ? settings as UserSettings : {} };
          await fs.promises.writeFile(userFile, JSON.stringify(userObj, null, 2));
        }
      }
      // Keep legacy file as a backup rather than deleting it.
      await fs.promises.rename(legacyFile, legacyFile + '.migrated');
    }
  } catch {
    // silent fail to avoid crashing API startup
  }
}

async function readUserFile(userId: string): Promise<User | null> {
  await migrateLegacyIfNeeded();
  const userFile = path.join(usersDir(), `${userId}.json`);
  if (!fs.existsSync(userFile)) return null;
  try {
    const raw = await fs.promises.readFile(userFile, 'utf-8');
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') {
      // Certains fichiers legacy n'ont pas de champ `id` interne : le nom de
      // fichier (userId) fait foi. On retombe dessus pour ne pas perdre les settings.
      return { id: data.id != null ? String(data.id) : userId, settings: data.settings && typeof data.settings === 'object' ? data.settings : {} };
    }
  } catch {
    return null;
  }
  return null;
}

async function writeUserFile(user: User): Promise<void> {
  await migrateLegacyIfNeeded();
  const userFile = path.join(usersDir(), `${user.id}.json`);
  await fs.promises.writeFile(userFile, JSON.stringify(user, null, 2));
}

export const getUserIds = async (): Promise<string[]> => {
  await migrateLegacyIfNeeded();
  await ensureUsersDir();
  const files = (await fs.promises.readdir(usersDir())).filter(f => f.endsWith('.json'));
  return files.map(f => f.replace('.json', ''));
};

export const getUsers = async (): Promise<User[]> => {
  const ids = await getUserIds();
  const users = await Promise.all(ids.map(id => readUserFile(id)));
  return users.filter((u): u is User => !!u);
};

export const getUserSettings = async (userId: string): Promise<UserSettings | null> => {
  const user = await readUserFile(userId);
  return user ? user.settings : null;
};

export const setUserSettings = async (userId: string, settings: UserSettings): Promise<UserSettings> => {
  const user = (await readUserFile(userId)) || { id: userId, settings: {} };
  user.settings = settings;
  await writeUserFile(user);
  return user.settings;
};

// Single key operations
export const getUserSetting = async (userId: string, key: string): Promise<unknown> => {
  const settings = await getUserSettings(userId);
  if (!settings) return undefined;
  return settings[key];
};

export const setUserSetting = async (userId: string, key: string, value: unknown): Promise<unknown> => {
  const user = (await readUserFile(userId)) || { id: userId, settings: {} };
  user.settings[key] = value;
  await writeUserFile(user);
  return user.settings[key];
};

export const deleteUserSetting = async (userId: string, key: string): Promise<{ deleted: boolean; previousValue?: unknown }> => {
  const user = await readUserFile(userId);
  if (!user) return { deleted: false };
  if (!(key in user.settings)) return { deleted: false };
  const previousValue = user.settings[key];
  delete user.settings[key];
  await writeUserFile(user);
  return { deleted: true, previousValue };
};
