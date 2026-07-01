import http from 'http';
import path from 'path';
import fs from 'fs';
import { NpcQuestsApiClient } from '../../api-client/src/index';

// Isolate DATA_PATH for this test file so it doesn't interfere with the others
const TEST_DATA_PATH = path.join(__dirname, 'tmp-data-channels');
process.env.DATA_PATH = TEST_DATA_PATH;

// now require app (will read DATA_PATH)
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

describe('Channels API', () => {
  const channelWithQuests = '7777777777';
  const channelWithoutQuests = '8888888888';

  test('GET /channels is empty before any channel exists', async () => {
    const channels = await client.listChannels();
    expect(Array.isArray(channels)).toBe(true);
    expect(channels).not.toContain(channelWithQuests);
    expect(channels).not.toContain(channelWithoutQuests);
  });

  test('GET /channels lists every channel that has a database', async () => {
    // Creating a quest creates the channel database with one quest.
    await client.createQuest(channelWithQuests, {
      id: 'channel-quest-id',
      title: 'Channel quest',
      description: 'Desc',
      createdBy: '1',
      dateCreated: new Date().toISOString(),
      players: [{ id: '1' }],
      icon: 'http://example.com/icon.png',
    } as any);

    // Listing quests on a fresh channel creates an empty database for it.
    const empty = await client.listQuests(channelWithoutQuests);
    expect(empty).toEqual([]);

    const channels = await client.listChannels();
    expect(channels).toContain(channelWithQuests);
    expect(channels).toContain(channelWithoutQuests);
  });

  test('GET /channels/withquests lists only channels having at least one quest', async () => {
    const withQuests = await client.listChannelsWithQuests();
    expect(withQuests).toContain(channelWithQuests);
    expect(withQuests).not.toContain(channelWithoutQuests);
  });
});
