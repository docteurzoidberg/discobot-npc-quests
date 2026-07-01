import http from 'http';
import path from 'path';
import fs from 'fs';
import { NpcQuestsApiClient } from '../../api-client/src/index';

// Isolate DATA_PATH so these tests don't interfere with the other suites.
const TEST_DATA_PATH = path.join(__dirname, 'tmp-data-extra');
process.env.DATA_PATH = TEST_DATA_PATH;

const { app } = require('../src/index');

jest.setTimeout(10000);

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
  if (fs.existsSync(TEST_DATA_PATH)) {
    fs.rmSync(TEST_DATA_PATH, { recursive: true, force: true });
  }
  if (server) {
    server.close(() => done());
    return;
  }
  done();
});

describe('Quests API — update / players / tags / reset', () => {
  const channelId = '1234567890';
  let questId: string;

  test('setup: create a quest', async () => {
    const created = await client.createQuest(channelId, {
      id: 'seed-id',
      title: 'Seed',
      description: 'Seed quest',
      createdBy: '111',
      dateCreated: new Date().toISOString(),
      players: [{ id: '111' }],
      icon: 'http://example.com/icon.png',
    } as any);
    questId = created.id;
    expect(typeof questId).toBe('string');
  });

  test('PUT /quests/:channelId/:questId updates a quest (and sets daily)', async () => {
    const fetched = await client.getQuest(channelId, questId);
    const updated = await client.updateQuest(channelId, questId, {
      ...fetched,
      title: 'Updated Title',
      daily: true,
    });
    expect(updated.title).toBe('Updated Title');
    expect(updated.daily).toBe(true);
    // unchanged fields are preserved
    expect(updated.createdBy).toBe('111');
    expect(updated.players.some((p) => p.id === '111')).toBe(true);
  });

  test('PUT /quests/:channelId/:questId/addplayer + DELETE removeplayer', async () => {
    const withPlayer = await client.addPlayer(channelId, questId, '222');
    expect(withPlayer.players.some((p) => p.id === '222')).toBe(true);

    const without = await client.removePlayer(channelId, questId, '222');
    expect(without.players.some((p) => p.id === '222')).toBe(false);
  });

  test('addplayer returns 404 for a missing quest', async () => {
    await expect(client.addPlayer(channelId, 'ZZNOPE', '999')).rejects.toThrow('Failed to add player to quest: 404');
  });

  test('POST /quests/:channelId/:questId/tag + DELETE tag (tags are lowercased)', async () => {
    const tagged = await client.addTag(channelId, questId, 'Urgent');
    expect(tagged.tags).toContain('urgent');

    const untagged = await client.removeTag(channelId, questId, 'urgent');
    expect(untagged.tags).not.toContain('urgent');
  });

  test('POST /quests/:channelId/reset resets daily quests in a channel', async () => {
    // The quest was marked daily by the update test above.
    const reset = await client.resetDailyQuestsInChannel(channelId);
    expect(Array.isArray(reset)).toBe(true);
    expect(reset.some((q) => q.id === questId)).toBe(true);

    const after = await client.getQuest(channelId, questId);
    expect(after.daily).toBe(false);
  });

  test('POST /quests/reset resets daily quests across all channels', async () => {
    // Re-arm the daily flag, then reset globally.
    const current = await client.getQuest(channelId, questId);
    await client.updateQuest(channelId, questId, { ...current, daily: true });

    const reset = await client.resetDailyQuests();
    expect(Array.isArray(reset)).toBe(true);
    expect(reset.some((q) => q.id === questId)).toBe(true);
  });
});
