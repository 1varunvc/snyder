// search/search.test.js
process.env.NODE_ENV = 'production';
process.env.ENABLE_YOUTUBE_INTEGRATION = 'true';
process.env.ENABLE_SPOTIFY_INTEGRATION = 'false';
process.env.ENABLE_AUTH_ROUTES = 'false';
process.env.ENABLE_CACHE = 'false';
process.env.YOUTUBE_API_KEY = 'secret-key';

const { test, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert');
const axios = require('axios');
const logger = require('../utils/logger');
const app = require('../server');

let logged;

beforeEach(() => {
  logged = [];
  ['info', 'warn', 'error', 'debug'].forEach((level) =>
    mock.method(logger, level, (message) => logged.push(message))
  );
});

afterEach(() => mock.restoreAll());

// Builds one video the way the YouTube API returns it
const video = (id, title, channelTitle, description = '') => ({
  id: { videoId: id },
  snippet: { title, channelTitle, description, publishedAt: '2024-01-01' },
});

// Requests a path from the real app on a free port
async function request(path) {
  const server = app.listen(0);
  try {
    return await fetch(`http://localhost:${server.address().port}${path}`);
  } finally {
    server.close();
  }
}

test('results are sorted into songs and videos with readable titles', async () => {
  mock.method(axios, 'get', async () => ({
    data: {
      items: [
        video(
          'a',
          'Tom &amp; Jerry',
          'Tom - Topic',
          'Provided to YouTube by X'
        ),
        video('b', 'Tere Naam (Lyrical)', 'Zee Music Company'),
        video('c', 'Halo (Lyrics)', 'Some Fan'),
        video('d', 'Halo (Official Video)', 'BeyonceVEVO'),
      ],
    },
  }));

  const response = await request('/api/search?q=song');
  const { audios, videos } = (await response.json()).youtube.tracks;

  assert.strictEqual(response.status, 200);
  assert.match(response.headers.get('netlify-cdn-cache-control'), /durable/);
  assert.deepStrictEqual(
    audios.map((item) => [item.videoId, item.title]),
    [
      ['a', 'Tom & Jerry'],
      ['b', 'Tere Naam (Lyrical)'],
    ]
  );
  assert.deepStrictEqual(
    videos.map((item) => item.videoId),
    ['c', 'd']
  );
});

test('a used up daily limit is reported, not cached, and does not log the key', async () => {
  mock.method(axios, 'get', async () => {
    throw Object.assign(new Error('Request failed with status code 403'), {
      response: {
        status: 403,
        data: { error: { errors: [{ reason: 'quotaExceeded' }] } },
      },
      config: { params: { key: 'secret-key' } },
    });
  });

  const response = await request('/api/search?q=song');
  const body = await response.json();

  assert.strictEqual(response.status, 503);
  assert.strictEqual(response.headers.get('cache-control'), 'no-store');
  assert.match(body.message, /daily limit/);
  assert.strictEqual(logged.join('\n').includes('secret-key'), false);
});

test('a refusal for another reason is not reported as the daily limit', async () => {
  mock.method(axios, 'get', async () => {
    throw Object.assign(new Error('Request failed with status code 403'), {
      response: {
        status: 403,
        data: { error: { errors: [{ reason: 'accessNotConfigured' }] } },
      },
    });
  });

  assert.strictEqual((await request('/api/search?q=song')).status, 500);
});

test('results have a duration and an audience, except where YouTube gives none', async () => {
  mock.method(axios, 'get', async (url) => ({
    data: {
      items: url.endsWith('/search')
        ? [
            video('a', 'Short', 'Artist'),
            video('b', 'Long', 'Artist'),
            video('c', 'Live', 'Artist'),
            video('d', 'Unknown', 'Artist'),
          ]
        : [
            ['a', 'PT3M7S', false],
            ['b', 'PT1H2S', true],
            ['c', 'P0D', false],
          ].map(([id, duration, madeForKids]) => ({
            id,
            contentDetails: { duration },
            status: { madeForKids },
          })),
    },
  }));

  const response = await request('/api/search?q=song');
  const { videos } = (await response.json()).youtube.tracks;

  assert.deepStrictEqual(
    videos.map((item) => [item.title, item.duration, item.isMadeForKids]),
    [
      ['Short', 187, false],
      ['Long', 3602, true],
      ['Live', undefined, false],
      ['Unknown', undefined, undefined],
    ]
  );
});

test('results are still sent when their durations cannot be fetched', async () => {
  mock.method(axios, 'get', async (url) => {
    if (!url.endsWith('/search')) throw new Error('Timeout');
    return { data: { items: [video('a', 'Halo', 'Artist')] } };
  });

  const response = await request('/api/search?q=song');

  assert.strictEqual(response.status, 200);
  assert.strictEqual(
    (await response.json()).youtube.tracks.videos[0].title,
    'Halo'
  );
});

test('a search without words is refused before it reaches YouTube', async () => {
  const get = mock.method(axios, 'get', async () => ({ data: { items: [] } }));

  const response = await request('/api/search?q=%20');

  assert.strictEqual(response.status, 400);
  assert.strictEqual(get.mock.callCount(), 0);
});

test('a query that is a list or an object is refused without a search', async () => {
  const search = mock.method(axios, 'get', async () => ({ data: {} }));

  for (const value of ['[]=song', '[toString]=song', '=one&q=two']) {
    const response = await request(`/api/search?q${value}`);

    assert.strictEqual(response.status, 400);
  }
  assert.strictEqual(search.mock.callCount(), 0);
});

test('saved videos get their current details, and missing ones are left out', async () => {
  const get = mock.method(axios, 'get', async () => ({
    data: {
      items: [
        {
          id: '7wtfhZwyrcc',
          snippet: {
            title: 'Rock & Roll',
            channelTitle: 'Artist',
            publishedAt: '2017-03-07',
            thumbnails: {},
          },
        },
      ],
    },
  }));

  const response = await request('/api/tracks?ids=7wtfhZwyrcc,fKopy74weus');

  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.headers.get('cache-control'), 'no-store');
  assert.deepStrictEqual((await response.json()).tracks, [
    {
      videoId: '7wtfhZwyrcc',
      title: 'Rock & Roll',
      videoYear: 2017,
      thumbnails: {},
      channelTitle: 'Artist',
    },
  ]);
  assert.match(get.mock.calls[0].arguments[0], /\/videos$/);
  assert.strictEqual(
    get.mock.calls[0].arguments[1].params.id,
    '7wtfhZwyrcc,fKopy74weus'
  );
});

test('video IDs that are missing, malformed, or too many are refused', async () => {
  const get = mock.method(axios, 'get', async () => ({ data: {} }));
  const tooMany = Array(51).fill('7wtfhZwyrcc').join(',');

  for (const query of [
    '',
    '?ids=',
    '?ids=short',
    '?ids[]=7wtfhZwyrcc',
    '?ids=7wtfhZwyrcc,',
    `?ids=${tooMany}`,
  ]) {
    const response = await request(`/api/tracks${query}`);

    assert.strictEqual(response.status, 400);
  }
  assert.strictEqual(get.mock.callCount(), 0);
});

test('the monthly search uses one search, and a failure does not log the key', async () => {
  const { default: monthlySearch } =
    await import('../netlify/functions/monthly-search.js');
  const search = mock.method(axios, 'get', async () => ({
    data: { items: [video('a', 'Believer', 'ImagineDragonsVEVO')] },
  }));

  await monthlySearch();
  assert.strictEqual(search.mock.callCount(), 1);
  assert.ok(logged.includes('The monthly search found 1 videos'));

  mock.method(axios, 'get', async () => {
    throw Object.assign(new Error('Request failed with status code 403'), {
      config: { params: { key: 'secret-key' } },
    });
  });
  await monthlySearch();

  assert.match(logged.at(-1), /The monthly search failed/);
  assert.strictEqual(logged.join('\n').includes('secret-key'), false);
});

test('the Netlify function answers a check of an old result with the full result', async () => {
  const { default: handler } = await import('../netlify/functions/api.js');
  mock.method(axios, 'get', async () => ({ data: { items: [] } }));
  const ask = (headers) =>
    handler(
      new Request('https://snyder.test/api/search?q=song', {
        headers: { 'x-nf-client-connection-ip': '192.0.2.1', ...headers },
      }),
      {}
    );

  const first = await ask({});
  const second = await ask({ 'if-none-match': first.headers.get('etag') });

  assert.strictEqual(second.status, 200);
  assert.ok((await second.json()).youtube);
});
