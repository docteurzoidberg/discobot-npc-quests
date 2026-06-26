import { NpcQuestsApiClient } from '../src/index';

// A light smoke test that does not require a running server; focuses on URL building
// In real usage, www-api tests can import this client and pass supertest app base URL.

describe('NpcQuestsApiClient URL building', () => {
  test('base url trim', async () => {
    const client = new NpcQuestsApiClient({ baseUrl: 'http://localhost:5000/' });
    // @ts-expect-error accessing private for test
    expect(client['baseUrl']).toBe('http://localhost:5000');
  });
});
