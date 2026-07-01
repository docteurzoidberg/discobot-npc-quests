export { };
import http from 'http';
import path from 'path';
import fs from 'fs';
import { NpcQuestsApiClient } from '../../api-client/src/index';

// Isolate DATA_PATH for this test file so user tests don't interfere with quest tests
const TEST_DATA_PATH = path.join(__dirname, 'tmp-data-users');
process.env.DATA_PATH = TEST_DATA_PATH;

const { app } = require('../src/index');

let server: http.Server;
let baseUrl: string;
let client: NpcQuestsApiClient;

beforeAll((done) => {
  if (fs.existsSync(TEST_DATA_PATH)) {
    fs.rmSync(TEST_DATA_PATH, { recursive: true, force: true });
  }
  fs.mkdirSync(TEST_DATA_PATH, { recursive: true });
  fs.mkdirSync(path.join(TEST_DATA_PATH, 'quests')); // required by app bootstrap
  const usersDir = path.join(TEST_DATA_PATH, 'users');
  fs.mkdirSync(usersDir);

  // Seed with an existing user file that contains a dictionary of key-value pairs in settings
  const seedUserId = '169141120339673088';
  const seedSettings = {
    PUBLIC_NAME: 'DrZoid',
    PUBLIC_AVATAR: '',
    ANNOUNCE_CREATE: true,
    ANNOUNCE_UNDELETE: false,
    ANNOUNCE_COMPLETE: true,
  };
  const seed = {
    id: seedUserId, // include id so current loader picks it up
    version: 1,
    dateCreated: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    settings: seedSettings,
  };
  fs.writeFileSync(path.join(usersDir, `${seedUserId}.json`), JSON.stringify(seed, null, 2));
  server = app.listen(0, () => {
    const address = server.address();
    if (typeof address === 'object' && address) {
      baseUrl = `http://127.0.0.1:${address.port}`;
      client = new NpcQuestsApiClient({ baseUrl });
    }
    done();
  });
});

afterAll((done) => {
  if (fs.existsSync(TEST_DATA_PATH)) {
    fs.rmSync(TEST_DATA_PATH, { recursive: true, force: true });
  }
  if (server) {
    server.close(() => done());
    return;
  }
  done();
});

describe('Users API (seeded with existing settings file)', () => {
  const userId = '169141120339673088';

  test('GET /users returns the seeded user merged from individual file', async () => {
    const list = await client.listUsers();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(userId);
    expect(list[0].settings).toMatchObject({
      PUBLIC_NAME: 'DrZoid',
      PUBLIC_AVATAR: '',
      ANNOUNCE_CREATE: true,
      ANNOUNCE_UNDELETE: false,
      ANNOUNCE_COMPLETE: true,
    });
  });

  test('GET /users/:userId/settings returns the seeded dictionary', async () => {
    const settings = await client.getUserSettings(userId);
    expect(settings).toMatchObject({
      PUBLIC_NAME: 'DrZoid',
      PUBLIC_AVATAR: '',
      ANNOUNCE_CREATE: true,
      ANNOUNCE_UNDELETE: false,
      ANNOUNCE_COMPLETE: true,
    });
  });

  test('PUT /users/:userId/settings overwrites with a new dictionary', async () => {
    const newSettings = {
      PUBLIC_NAME: 'Zoid',
      THEME: 'dark',
      ANNOUNCE_COMPLETE: false,
    };
    const saved = await client.setUserSettings(userId, newSettings);
    expect(saved).toEqual(newSettings);

    const readBack = await client.getUserSettings(userId);
    expect(readBack).toEqual(newSettings);
  });

  test('Per-key GET/PUT/DELETE operations', async () => {
    // Set a key
    const value = await client.setUserSetting(userId, 'NEW_FLAG', true);
    expect(value).toBe(true);

    // Get the key
    const fetched = await client.getUserSetting(userId, 'NEW_FLAG');
    expect(fetched).toBe(true);

    // Delete the key
    const del = await client.deleteUserSetting(userId, 'NEW_FLAG');
    expect(del.deleted).toBe(true);
    expect(del.previousValue).toBe(true);

    // Confirm deletion
    const afterDelete = await client.getUserSetting(userId, 'NEW_FLAG');
    expect(afterDelete).toBeUndefined();
  });
});
