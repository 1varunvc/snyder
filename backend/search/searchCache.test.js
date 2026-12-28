// search/searchCache.test.js
process.env.NODE_ENV = 'development';
process.env.ENABLE_YOUTUBE_INTEGRATION = 'true';
process.env.ENABLE_SPOTIFY_INTEGRATION = 'false';
process.env.ENABLE_AUTH_ROUTES = 'false';
process.env.ENABLE_CACHE = 'true';
process.env.YOUTUBE_API_KEY = 'secret-key';

const { test, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert');
const axios = require('axios');

// Stands in for Redis. The real client connects as soon as it is loaded, so this has to come first.
const stored = new Map();
const lifetimes = new Map();
const redisPath = require.resolve('../utils/redisClient');
require.cache[redisPath] = {
  id: redisPath,
  filename: redisPath,
  loaded: true,
  exports: {
    get: async (key) => stored.get(key) ?? null,
    setEx: async (key, ttl, value) => {
      stored.set(key, value);
      lifetimes.set(key, ttl);
    },
  },
};

const config = require('../config/config');
const spotifyAPI = require('../spotify/spotifyAPI');
const app = require('../server');

const VIDEO_ID = '7wtfhZwyrcc';
const snippet = {
  title: 'Believer',
  channelTitle: 'ImagineDragonsVEVO',
  thumbnails: {},
};

// Answers every service that the backend asks
const answer = async (url) => {
  if (url.includes('returnyoutubedislikeapi')) {
    return { data: { id: VIDEO_ID, likes: 1, viewCount: 2, dislikes: 3 } };
  }
  if (url.endsWith('/search')) {
    return { data: { items: [{ id: { videoId: VIDEO_ID }, snippet }] } };
  }
  const contentDetails = { duration: 'PT3M' };
  return { data: { items: [{ id: VIDEO_ID, snippet, contentDetails }] } };
};

const fail = async () => {
  throw Object.assign(new Error('Request failed with status code 400'), {
    response: { status: 400 },
  });
};

// Requests a path from the real app on a free port
async function request(path) {
  const server = app.listen(0);
  try {
    return await fetch(`http://localhost:${server.address().port}${path}`);
  } finally {
    server.close();
  }
}

beforeEach(() => {
  stored.clear();
  config.youtube.enableYouTubeIntegration = true;
  config.spotify.enableSpotifyIntegration = false;
});

afterEach(() => mock.restoreAll());

test('a failed YouTube search is not stored, and the next one asks again', async () => {
  mock.method(axios, 'get', fail);
  assert.strictEqual((await request('/api/search?q=fast')).status, 500);
  assert.strictEqual(stored.size, 0);

  mock.method(axios, 'get', answer);
  assert.strictEqual((await request('/api/search?q=fast')).status, 200);

  const unused = mock.method(axios, 'get', fail);
  assert.strictEqual((await request('/api/search?q=fast')).status, 200);
  assert.strictEqual(unused.mock.callCount(), 0);
});

test('results without the part from Spotify are stored neither in Redis nor by Netlify', async () => {
  config.spotify.enableSpotifyIntegration = true;
  mock.method(axios, 'get', answer);
  mock.method(spotifyAPI, 'search', fail);

  const response = await request('/api/search?q=fast');

  assert.strictEqual(response.status, 200);
  assert.strictEqual(stored.has('unifiedSearch:fast'), false);
  assert.strictEqual(response.headers.get('netlify-cdn-cache-control'), null);
  assert.strictEqual(response.headers.get('cache-control'), 'no-store');
});

test('results without durations are kept for five minutes only', async () => {
  mock.method(axios, 'get', (url) =>
    url.endsWith('/videos') ? fail() : answer(url)
  );

  const response = await request('/api/search?q=fast');

  assert.strictEqual(response.status, 200);
  assert.deepStrictEqual(Object.keys(await response.json()).sort(), [
    'spotify',
    'youtube',
  ]);
  assert.strictEqual(stored.has('unifiedSearch:fast'), false);
  assert.strictEqual(
    response.headers.get('netlify-cdn-cache-control'),
    'public, durable, max-age=300'
  );
});

test('no cache keeps results for more than 30 days after YouTube sent them', async () => {
  const DAY = 24 * 60 * 60;
  const start = Date.now();
  const now = mock.method(Date, 'now', () => start);
  mock.method(axios, 'get', answer);

  const first = await request('/api/search?q=fast');

  assert.strictEqual((await first.json()).youtube.fetchedAt, start);
  assert.strictEqual(
    first.headers.get('netlify-cdn-cache-control'),
    `public, durable, max-age=${30 * DAY}`
  );

  // Ten days later the combined results are gone, and they are built again from the stored answer of YouTube
  stored.delete('unifiedSearch:fast');
  now.mock.mockImplementation(() => start + 10 * DAY * 1000);

  const later = await request('/api/search?q=fast');

  assert.strictEqual((await later.json()).youtube.fetchedAt, start);
  assert.strictEqual(lifetimes.get('unifiedSearch:fast'), 20 * DAY);
  assert.strictEqual(
    later.headers.get('netlify-cdn-cache-control'),
    `public, durable, max-age=${20 * DAY}`
  );
});

test('the answer that YouTube is switched off is not stored', async () => {
  config.youtube.enableYouTubeIntegration = false;

  assert.strictEqual((await request('/api/search?q=fast')).status, 403);
  assert.strictEqual(stored.size, 0);
});

test('stored results are served when YouTube is switched off, and nothing new is fetched', async () => {
  const get = mock.method(axios, 'get', answer);
  const paths = [
    '/api/youtube/search?q=fast',
    `/api/youtube/details/${VIDEO_ID}`,
    '/api/search?q=fast',
  ];
  const earlier = new Map();
  for (const path of paths) {
    earlier.set(path, await (await request(path)).json());
  }
  const calls = get.mock.callCount();

  config.youtube.enableYouTubeIntegration = false;

  for (const path of paths) {
    const response = await request(path);
    assert.strictEqual(response.status, 200, path);
    assert.deepStrictEqual(await response.json(), earlier.get(path));
  }
  for (const path of [
    '/api/youtube/search?q=new',
    '/api/youtube/details/fKopy74weus',
    '/api/search?q=new',
  ]) {
    assert.strictEqual((await request(path)).status, 403, path);
  }
  assert.strictEqual(get.mock.callCount(), calls);
});
