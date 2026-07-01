import http from 'http';
import path from 'path';
import fs from 'fs';
import { NpcQuestsApiClient } from '../../api-client/src/index';

// Set DATA_PATH BEFORE requiring the app so index.js uses it
const TEST_DATA_PATH = path.join(__dirname, 'tmp-data');
process.env.DATA_PATH = TEST_DATA_PATH;

// now require app (will read DATA_PATH)
const { app } = require('../src/index');

jest.setTimeout(10000); // Increase timeout to 10 seconds

let server: http.Server;
let baseUrl: string;
let client: NpcQuestsApiClient;

beforeAll((done) => {
  if (fs.existsSync(TEST_DATA_PATH)) {
    fs.rmSync(TEST_DATA_PATH, { recursive: true, force: true });
  }
  fs.mkdirSync(TEST_DATA_PATH, { recursive: true });
  fs.mkdirSync(path.join(TEST_DATA_PATH, 'quests'));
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
  // Cleanup test data directory
  if (fs.existsSync(TEST_DATA_PATH)) {
    fs.rmSync(TEST_DATA_PATH, { recursive: true, force: true });
  }
  if (server) {
    server.close(() => done());
    return;
  }
  done();
});

describe('Quests API', () => {
  const channelId = '1234567890';

  test('POST /quests/:channelId creates quest', async () => {
    const created = await client.createQuest(channelId, {
      id: 'test-quest-id',
      title: 'Test Quest',
      description: 'Desc',
      createdBy: '111',
      dateCreated: new Date().toISOString(),
      players: [{ id: '111' }],
      private: false,
      icon: 'http://example.com/icon.png',
    } as any);
    expect(created).toHaveProperty('id');
    expect(typeof created.id).toBe('string');
    expect(created).toHaveProperty('title');
    expect(created.title).toBe('Test Quest');
    expect(created).toHaveProperty('description');
    expect(created.description).toBe('Desc');
    expect(created).toHaveProperty('createdBy');
    expect(created.createdBy).toBe('111');
    expect(created).toHaveProperty('dateCreated');
    expect(new Date(created.dateCreated!).toString()).not.toBe('Invalid Date');
    expect(created).toHaveProperty('players');
    expect(Array.isArray(created.players)).toBe(true);
    expect(created.players[0]).toHaveProperty('id');
    expect(created.players[0].id).toBe('111');
    expect(created).toHaveProperty('icon');
    expect(created.icon).toBe('http://example.com/icon.png');
  });

  test('POST /quests/:channelId generates the id server-side when none is provided', async () => {
    const created = await client.createQuest(channelId, {
      title: 'No id',
      description: 'x',
      createdBy: '1',
      dateCreated: new Date().toISOString(),
      players: [{ id: '1' }],
      icon: 'http://example.com/icon.png',
    } as any);
    expect(created).toHaveProperty('id');
    expect(typeof created.id).toBe('string');
    expect(created.id.length).toBeGreaterThan(0);
    expect(created.title).toBe('No id');
  });

  test('POST /quests/:channelId returns 400 for missing players', async () => {
    await expect(
      client.createQuest(channelId, {
        id: 'no-players-id',
        title: 'No players',
        description: 'x',
        createdBy: '1',
        dateCreated: new Date().toISOString(),
        icon: 'http://example.com/icon.png',
      } as any)
    ).rejects.toThrow('Failed to create quest: 400');
  });

  test('GET /quests/:channelId lists quests', async () => {
    const list = await client.listQuests(channelId);
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(0);
  });

  test('GET /quests/:channelId/:questId returns a single quest by id', async () => {
    const created = await client.createQuest(channelId, {
      id: 'fetch-me-id',
      title: 'Fetch Me',
      description: 'By id',
      createdBy: '222',
      dateCreated: new Date().toISOString(),
      players: [{ id: '222' }],
      icon: 'http://example.com/icon.png',
    } as any);

    const fetched = await client.getQuest(channelId, created.id);
    expect(fetched.id).toBe(created.id);
    expect(fetched.title).toBe('Fetch Me');
    expect(fetched.createdBy).toBe('222');
  });

  test('GET /quests/:channelId/:questId throws when the quest does not exist', async () => {
    await expect(client.getQuest(channelId, 'ZZNOPE')).rejects.toThrow('Quest not found');
  });

  test('GET /quests/:channelId/:questId returns 400 for an invalid channelId', async () => {
    await expect(client.getQuest('not-numeric', 'AA')).rejects.toThrow('Failed to get quest: 400');
  });

  test('DELETE /quests/:channelId/:questId returns 404 for a missing quest', async () => {
    await expect(client.deleteQuest(channelId, 'ZZNOPE')).rejects.toThrow('Failed to delete quest: 404');
  });

  test('Lifecycle: start, complete, uncomplete, delete, undelete', async () => {
    const created = await client.createQuest(channelId, {
      id: 'lifecycle-quest-id',
      title: 'Lifecycle',
      description: 'Flow',
      createdBy: '111',
      dateCreated: new Date().toISOString(),
      players: [{ id: '111' }],
      icon: 'http://example.com/icon.png',
    } as any);
    const questId = created.id;

    const started = await client.startQuest(channelId, questId, '111');
    expect(started.startedBy).toBe('111');
    expect(started).toHaveProperty('dateStarted');

    const stopped = await client.stopQuest(channelId, questId, '111');
    expect(stopped.startedBy).toBeNull();
    expect(stopped.dateStarted).toBeNull();

    const completed = await client.completeQuest(channelId, questId, '111');
    expect(completed.completedBy).toBe('111');
    expect(completed).toHaveProperty('dateCompleted');

    const uncompleted = await client.uncompleteQuest(channelId, questId);
    expect(uncompleted.dateCompleted).toBeNull();

    const deleted = await client.deleteQuest(channelId, questId);
    expect(deleted).toHaveProperty('dateDeleted');

    const undeleted = await client.undeleteQuest(channelId, questId);
    expect(undeleted.dateDeleted).toBeNull();
  });
});
