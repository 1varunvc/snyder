// App.test.js
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { splitTitle } from './components/SongTitle';
import handPicked from './data/handPicked';
import {
  click,
  player,
  reportState,
  resetPage,
  respond,
  search,
  track,
} from './testHelpers';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

beforeEach(() => resetPage());

afterEach(() => jest.restoreAllMocks());

test('a chosen song plays, and the next one follows when it ends', async () => {
  respond(
    200,
    [track('a', 'First'), track('b', 'Second')],
    [track('c', 'Clip')]
  );
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));

  const nowPlaying = await screen.findByLabelText('Now playing');
  await within(nowPlaying).findByRole('button', { name: 'Next' });
  expect(global.fetch).toHaveBeenCalledWith('/api/search?q=song');
  expect(within(nowPlaying).getByText('Up next (1)')).toBeInTheDocument();
  await act(async () => {});
  expect(player.played).toEqual(['a']);

  act(() => player.events.onStateChange({ data: 0 }));

  expect(player.played).toEqual(['a', 'b']);
  expect(document.title).toBe('song | Snyder');
  reportState(1);
  expect(document.title).toBe('Second | Snyder');
});

test('a song can be added to the queue and removed from it', async () => {
  respond(200, [track('a', 'First')], [track('c', 'Clip')]);
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  click('Add Clip to a list');
  click('Add to queue');
  expect(await screen.findByText('Up next (1)')).toBeInTheDocument();

  userEvent.click(
    screen.getByRole('button', { name: 'Remove Clip from the queue' })
  );
  expect(await screen.findByText('Up next (0)')).toBeInTheDocument();
  await act(async () => {});
});

test('songs are still offered when search is unavailable', async () => {
  respond(503);
  render(<App />);

  search('song');

  expect(await screen.findByText(/new searches are used up/)).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Songs to Try' })
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', {
      name: new RegExp(`^${handPicked[0].title}`),
    })
  ).toBeInTheDocument();
});

test('a long list opens with the focus on the first new song', async () => {
  respond(503);
  render(<App />);
  search('song');
  await screen.findByRole('heading', { name: 'Songs to Try' });
  const songs = () => document.querySelectorAll('.trackPlay');
  expect(songs()).toHaveLength(5);

  click(`Show ${handPicked.length - 5} more from Songs to Try`);

  expect(songs()).toHaveLength(handPicked.length);
  expect(songs()[5]).toHaveFocus();
  expect(screen.queryByRole('button', { name: /^Show/ })).toBeNull();
});

test('a failed search offers the other searches of the visitor', async () => {
  window.localStorage.setItem('snyder-searches', '["Song", "Queen"]');
  respond(503);
  render(<App />);
  search('song');
  await screen.findByRole('heading', { name: 'Recent Searches' });
  const main = within(screen.getByRole('main'));
  expect(main.queryByRole('link', { name: 'Song' })).toBeNull();

  respond(200, [track('a', 'First')]);
  userEvent.click(main.getByRole('link', { name: 'Queen' }));

  expect(
    await screen.findByRole('button', { name: /^First/ })
  ).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith('/api/search?q=queen');
});

test('the search bar of the home page suggests one of the songs, and an empty search does nothing', async () => {
  respond(200, [track('a', 'First')]);
  render(<App />);
  const field = () => screen.getByRole('searchbox');
  const hint = field().placeholder;
  expect(handPicked.map(({ title }) => `Try "${title}"`)).toContain(hint);

  userEvent.type(field(), '{enter}');
  expect(global.fetch).not.toHaveBeenCalled();
  expect(field().placeholder).toBe(hint);

  search('song');
  await screen.findByRole('button', { name: /^First/ });
  expect(field().placeholder).toBe('Song or artist');
});

test('the songs to try have another order each time the page is loaded', () => {
  const load = (random) => {
    let songs;
    jest.spyOn(Math, 'random').mockReturnValue(random);
    jest.isolateModules(() => {
      songs = require('./data/handPicked').default;
    });
    return songs.map(({ videoId }) => videoId);
  };

  const first = load(0);
  const second = load(0.5);

  expect(second).not.toEqual(first);
  expect([...second].sort()).toEqual([...first].sort());
});

test('the songs to try are all different and have the shape of a video', () => {
  const count = (key) => new Set(handPicked.map((song) => song[key])).size;

  expect(count('videoId')).toBe(handPicked.length);
  expect(count('channelTitle')).toBe(handPicked.length);
  handPicked.forEach(({ videoId }) => expect(videoId).toMatch(/^[\w-]{11}$/));
});

test('a song that is added after the last one has ended starts right away', async () => {
  respond(200, [track('a', 'First')], [track('c', 'Clip')]);
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 0 }));
  click('Add Clip to a list');
  click('Add to queue');

  await waitFor(() => expect(player.played).toEqual(['a', 'c']));
});

test('a video that cannot be played is skipped and leaves the queue', async () => {
  respond(200, [
    track('a', 'First'),
    track('b', 'Broken'),
    track('c', 'Third'),
  ]);
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
  userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() => expect(player.played).toEqual(['a', 'b']));
  act(() => player.events.onError({ data: 150 }));

  expect(
    await screen.findByText(/owner of "Broken" does not allow it.*skipped/)
  ).toBeVisible();
  expect(player.played).toEqual(['a', 'b', 'c']);

  userEvent.click(screen.getByRole('button', { name: 'Previous' }));

  await waitFor(() => expect(player.played).toEqual(['a', 'b', 'c', 'a']));
  expect(screen.queryByText(/does not allow it/)).not.toBeInTheDocument();
});

test('searching for the same words again tries again', async () => {
  respond(503);
  render(<App />);
  search('song');
  await screen.findByText(/new searches are used up/);

  respond(200, [track('a', 'First')]);
  click('Try again');

  expect(
    await screen.findByRole('button', { name: /^First/ })
  ).toBeInTheDocument();
});

test('going back to a search shows its results without a new search', async () => {
  respond(200, [track('a', 'First')]);
  render(<App />);
  search('song');
  await screen.findByRole('button', { name: /^First/ });

  userEvent.click(screen.getByRole('link', { name: 'Library' }));
  expect(
    screen.queryByRole('button', { name: /^First/ })
  ).not.toBeInTheDocument();
  search('song');

  expect(screen.getByRole('button', { name: /^First/ })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('the slash key goes to the search bar, and the space bar pauses and plays', async () => {
  respond(200, [track('a', 'First')]);
  render(<App />);
  fireEvent.keyDown(document.body, { key: '/' });
  expect(screen.getByRole('searchbox')).toHaveFocus();

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 1 }));
  const current = screen.getByRole('button', { name: /^First/ });
  fireEvent.keyDown(current, { key: ' ' });
  expect(player.calls).toEqual(['pause']);

  act(() => player.events.onStateChange({ data: 2 }));
  fireEvent.keyDown(document.body, { key: ' ' });
  fireEvent.keyDown(screen.getByRole('searchbox'), { key: ' ' });
  expect(player.calls).toEqual(['pause', 'play']);
});

// Searches for these songs and plays the first one
const playFirst = async (...songs) => {
  respond(200, songs);
  render(<App />);
  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
};

// Lets the current song play until this second
const playUntil = (seconds) => {
  jest.useFakeTimers();
  player.time = seconds;
  reportState(1);
  act(() => jest.advanceTimersByTime(500));
  jest.useRealTimers();
};

const upNext = () =>
  within(screen.getByLabelText('Now playing'))
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('.trackTitle').textContent);

const FIRST = track('a', 'First');
const SECOND = track('b', 'Second');
const THIRD = track('c', 'Third');
const FOURTH = track('d', 'Fourth');

test('added songs come next in their order, and stay when another song is chosen', async () => {
  await playFirst(FIRST, SECOND, THIRD, FOURTH);

  click('Add Fourth to a list');
  click('Add to queue');
  expect(screen.getByText('Plays next')).toBeInTheDocument();
  click('Add Third to a list');
  click('Add to queue');
  expect(screen.getByText('Plays after 1 song you added')).toBeInTheDocument();
  expect(upNext()).toEqual(['Fourth', 'Third', 'Second']);

  const results = screen.getByRole('main');
  userEvent.click(within(results).getByRole('button', { name: /^Second/ }));
  expect(upNext()).toEqual(['Fourth', 'Third']);
});

test('the queue can be cleared, and undo brings it back', async () => {
  await playFirst(FIRST, SECOND, THIRD);

  click('Clear');
  expect(upNext()).toEqual([]);
  expect(screen.getByRole('heading', { name: 'Up Next' })).toHaveFocus();

  click('Undo');
  expect(upNext()).toEqual(['Second', 'Third']);
});

test('pressing the current song pauses it and leaves the queue alone', async () => {
  await playFirst(FIRST, SECOND);
  reportState(1);

  click(/^First/);

  expect(player.calls).toEqual(['pause']);
  expect(player.played).toEqual(['a']);
});

test('dragging the position jumps once, when the handle is let go', async () => {
  await playFirst(FIRST);
  jest.useFakeTimers();
  try {
    reportState(1);
    act(() => jest.advanceTimersByTime(500)); // The length of the song arrives
    const slider = screen.getByRole('slider', { name: 'Position in the song' });

    fireEvent.input(slider, { target: { value: '50' } });
    fireEvent.input(slider, { target: { value: '90' } });
    act(() => jest.advanceTimersByTime(1000));
    expect(player.calls).toEqual([]);
    expect(slider).toHaveValue('90');

    act(() => {
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(player.calls).toEqual(['seek 90']);
    click('Previous');
    expect(player.calls).toEqual(['seek 90', 'seek 0']);
  } finally {
    jest.useRealTimers();
  }
});

test('after the last song the queue can start again, by a button or by itself', async () => {
  await playFirst(FIRST, SECOND);
  click('Next');
  reportState(0);
  expect(screen.getByText('That was the last song.')).toBeInTheDocument();
  click('Play again from the start');
  await waitFor(() => expect(player.played).toEqual(['a', 'b', 'a']));

  click('Repeat is off');
  click('Next');
  reportState(0);
  await waitFor(() => expect(player.played.slice(3)).toEqual(['b', 'a']));

  click('Repeat the queue');
  expect(
    screen.getByRole('button', { name: 'Repeat this song' })
  ).toBeVisible();
  reportState(1);
  reportState(0);
  expect(player.calls.slice(-2)).toEqual(['seek 0', 'play']);
});

test.each([
  [150, /owner of "First" does not allow it/],
  [100, /"First" was removed from YouTube or made private/],
  [5, /"First" could not be played/],
])('the last song says why it does not play (%i)', async (data, reason) => {
  await playFirst(FIRST);

  act(() => player.events.onError({ data }));

  const nowPlaying = screen.getByLabelText('Now playing');
  expect(within(nowPlaying).getByText(reason)).toBeInTheDocument();
  expect(
    within(nowPlaying).getByRole('link', { name: 'Open on YouTube' })
  ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=a');
  expect(
    within(nowPlaying).getByRole('button', { name: 'Play' })
  ).toBeDisabled();
});

test('a blocked player says so and can be tried again', async () => {
  const { YT } = window;
  delete window.YT;
  await playFirst(FIRST);

  const failed = document.querySelector('script[src*="iframe_api"]');
  await act(async () => failed.onerror());
  expect(screen.getByText(/player did not load/)).toBeInTheDocument();

  click('Try again');
  const next = document.querySelector('script[src*="iframe_api"]');
  expect(next).not.toBe(failed);
  window.YT = YT;
  await act(async () => window.onYouTubeIframeAPIReady());
  await act(async () => {});

  expect(screen.queryByText(/player did not load/)).not.toBeInTheDocument();
  expect(player.played).toEqual(['a']);
});

test('the next visit offers the queue, and goes on where it stopped', async () => {
  await playFirst(FIRST, SECOND);
  playUntil(100);
  cleanup();
  window.history.replaceState(null, '', '/');

  render(<App />);
  expect(screen.getByText('Stopped at 1:40, 1 song up next')).toBeVisible();
  click('Continue');
  await act(async () => {});

  expect(player.played).toEqual(['a']);
  expect(player.options.playerVars.start).toBe(100);
  expect(upNext()).toEqual(['Second']);

  // A queue that has ended is not offered again, unless its last song is played once more
  click('Next');
  reportState(0);
  expect(window.localStorage.getItem('snyder-queue')).toBeNull();
  reportState(1);
  expect(window.localStorage.getItem('snyder-queue')).toMatch('Second');
});

test('the volume and the repeat mode stay the same on the next visit', async () => {
  await playFirst(FIRST);
  fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), {
    target: { value: '30' },
  });
  click('Mute');
  click('Repeat is off');
  cleanup();
  window.history.replaceState(null, '', '/?library');

  await playFirst(FIRST);

  expect(player.volume).toBe(30);
  expect(player.isMuted).toBe(true);
  expect(
    screen.getByRole('button', { name: 'Repeat the queue' })
  ).toBeVisible();
});

test.each([
  [false, 'https://www.youtube.com'],
  [true, 'https://www.youtube-nocookie.com'],
  [undefined, 'https://www.youtube-nocookie.com'],
])(
  'a video that is made for kids plays without tracking (%s)',
  async (isMadeForKids, host) => {
    await playFirst({ ...FIRST, isMadeForKids });

    expect(player.options.host).toBe(host);
  }
);

test('the notice is in the footer of the home page, and no address is there twice', async () => {
  respond(200, [FIRST]);
  render(<App />);
  const footer = screen.getByRole('contentinfo');
  const addresses = () =>
    within(footer)
      .getAllByRole('link')
      .map(({ href }) => href.split('#')[0]);

  expect(within(footer).getByText(/This project is archived/)).toBeVisible();
  expect(new Set(addresses()).size).toBe(addresses().length);

  search('song');
  await screen.findByRole('button', { name: /^First/ });

  expect(within(footer).queryByText(/This project is archived/)).toBeNull();
  expect(addresses()).toContain('https://github.com/1varunvc/snyder');
  expect(addresses()).toContain('https://github.com/MetrolistGroup/Metrolist');
});

test('the queue moves between a normal video and one that is made for kids', async () => {
  await playFirst(FIRST, { ...SECOND, isMadeForKids: true }, THIRD);

  click('Next');
  await act(async () => {});
  expect(player.options.host).toBe('https://www.youtube-nocookie.com');
  expect(player.options.videoId).toBe('b');

  click('Next');
  await act(async () => {});
  expect(player.options.host).toBe('https://www.youtube.com');
  expect(player.played).toEqual(['c']);
});

test('undo after a removal leaves a list alone that was chosen since then', async () => {
  await playFirst(FIRST, SECOND, THIRD);
  click('Clear');
  const results = screen.getByRole('main');
  userEvent.click(within(results).getByRole('button', { name: /^Second/ }));

  click('Undo');

  expect(upNext()).toEqual(['Third']);
});

test('a queue that repeats goes on when its last song cannot be played', async () => {
  await playFirst(FIRST, SECOND);
  click('Repeat is off');
  click('Next');

  act(() => player.events.onError({ data: 150 }));

  await waitFor(() => expect(player.played).toEqual(['a', 'b', 'a']));
  expect(screen.getByText(/"Second".*skipped/)).toBeInTheDocument();
});

test('a drag that ends where it began does not stop the position', async () => {
  await playFirst(FIRST);
  jest.useFakeTimers();
  try {
    reportState(1);
    act(() => jest.advanceTimersByTime(500));
    const slider = screen.getByRole('slider', { name: 'Position in the song' });
    fireEvent.input(slider, { target: { value: '50' } });

    fireEvent.pointerUp(slider);
    player.time = 7;
    act(() => jest.advanceTimersByTime(500));

    expect(slider).toHaveValue('7');
    expect(player.calls).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});

test('a song that is chosen while the player is blocked starts at its beginning', async () => {
  await playFirst(FIRST, SECOND);
  playUntil(100);
  cleanup();
  window.history.replaceState(null, '', '/');
  // This player never gets ready
  window.YT = {
    Player: class {
      destroy() {}
    },
  };
  render(<App />);
  click('Continue');
  await act(async () => {});
  expect(screen.getByText('1:40')).toBeInTheDocument();

  userEvent.click(
    within(screen.getByLabelText('Now playing')).getByRole('button', {
      name: /^Second/,
    })
  );

  expect(JSON.parse(window.localStorage.getItem('snyder-position'))).toEqual({
    videoId: 'b',
    seconds: 0,
  });
});

test.each([
  [429, /a lot of searches in a short time/],
  [500, /not answering searches/],
])('a failed search says why (%i)', async (status, reason) => {
  respond(status);
  render(<App />);

  search('song');

  expect(await screen.findByText(reason)).toBeInTheDocument();
});

test.each([
  [0, undefined],
  [2 * HOUR, 'These are stored results from earlier today.'],
  [DAY, 'These are stored results from yesterday.'],
  [12 * DAY, 'These are stored results from 12 days ago.'],
])('stored results say when they are from (%i ms)', async (age, note) => {
  const noon = new Date(2026, 5, 20, 12).getTime();
  jest.spyOn(Date, 'now').mockReturnValue(noon);
  respond(200, [FIRST], [], [], noon - age);
  render(<App />);

  search('song');
  await screen.findByRole('button', { name: /^First/ });

  expect(screen.queryByText(/stored results/)?.textContent).toBe(note);
});

test('a song from stored results keeps the date of its details', async () => {
  const fetchedAt = Date.now() - 12 * DAY;
  respond(200, [FIRST], [], [], fetchedAt);
  render(<App />);
  search('song');

  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
  reportState(1);

  const { details } = JSON.parse(window.localStorage.getItem('snyder-library'));
  expect(details[FIRST.videoId].fetchedAt).toBe(fetchedAt);
});

test('without a connection a search says so and offers no songs', async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  render(<App />);

  search('song');

  expect(await screen.findByText(/There is no connection/)).toBeInTheDocument();
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Songs to Try' })).toBeNull();
});

test('the same words in other capitals are one search, and it is offered again', async () => {
  respond(200, [FIRST]);
  render(<App />);
  search('Imagine  Dragons');
  await screen.findByRole('button', { name: /^First/ });
  expect(global.fetch).toHaveBeenCalledWith('/api/search?q=imagine%20dragons');

  click('Clear the search');
  search('IMAGINE DRAGONS');
  expect(screen.getByRole('button', { name: /^First/ })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);

  click('Clear the search');
  expect(
    screen.getByRole('button', { name: 'IMAGINE DRAGONS' })
  ).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /^Forget/ })).toHaveLength(1);
  click('Forget the search for IMAGINE DRAGONS');
  expect(
    screen.queryByRole('button', { name: 'IMAGINE DRAGONS' })
  ).not.toBeInTheDocument();
});

test.each([
  [
    'Imagine Dragons - Natural (Lyrics)',
    'ImagineDragonsVEVO',
    ['Imagine Dragons - ', 'Natural', ' (Lyrics)'],
  ],
  [
    'Demons (Live In Vegas) (Official Audio)',
    'Imagine Dragons - Topic',
    ['', 'Demons (Live In Vegas)', ' (Official Audio)'],
  ],
  [
    'Someone Else - Believer (Cover)',
    'ImagineDragonsVEVO',
    ['', 'Someone Else - Believer (Cover)', ''],
  ],
  ['(Official Video)', 'Artist', ['', '(Official Video)', '']],
  ['\u591c - Lyrics', '\u591c', ['\u591c - ', 'Lyrics', '']],
])('the name of the song is found in "%s"', (title, channelTitle, parts) => {
  expect(splitTitle({ title, channelTitle })).toEqual(parts);
});
