// library/library.test.js
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import handPicked from '../data/handPicked';
import {
  click,
  player,
  reportState,
  resetPage,
  respond,
  search,
  track,
} from '../testHelpers';
import { buildBackup, readBackup } from './backup';
import { emptyLibrary, libraryReducer } from './libraryReducer';
import { loadLibrary } from './libraryStorage';
import { loadQueue } from '../player/savedQueue';
import { buildPlaylistLink, readPlaylistLink } from './playlistLink';

const DAY = 24 * 60 * 60 * 1000;
const ONE = 'aaaaaaaaaaa';
const TWO = 'bbbbbbbbbbb';
const THREE = 'ccccccccccc';
const FOUR = 'ddddddddddd'; // Never saved by an earlier visit

// Saves a library as an earlier visit would have left it
const saveVisit = (daysAgo, lists) => {
  const details = Object.fromEntries(
    [ONE, TWO, THREE].map((id) => [
      id,
      {
        title: `Old ${id[0]}`,
        channelTitle: 'Artist',
        videoYear: 2024,
        isMadeForKids: false,
        fetchedAt: Date.now() - daysAgo * DAY,
      },
    ])
  );
  window.localStorage.setItem(
    'snyder-library',
    JSON.stringify({ ...emptyLibrary, ...lists, details })
  );
};

const titles = () =>
  within(screen.getByRole('main'))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.trackTitle').textContent);

beforeEach(() => resetPage());
afterEach(() => jest.restoreAllMocks());

test('a song goes to the favorites and to a new playlist, and both survive a new visit', async () => {
  respond(200, [track(ONE, 'First')]);
  const { unmount } = render(<App />);
  search('song');
  userEvent.click(
    await screen.findByRole('button', { name: 'Add First to a list' })
  );

  click('Favorites');
  click('New playlist');
  userEvent.type(
    screen.getByRole('textbox', { name: 'Name of the playlist' }),
    'Road Trip{enter}'
  );
  expect(screen.getByRole('button', { name: 'Road Trip' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  unmount();

  window.history.replaceState(null, '', '/?library');
  render(<App />);
  expect(
    screen.getByRole('link', { name: 'Favorites 1 song' })
  ).toBeInTheDocument();
  userEvent.click(screen.getByRole('link', { name: 'Road Trip 1 song' }));

  expect(screen.getByRole('heading', { name: 'Road Trip' })).toHaveFocus();
  expect(titles()).toEqual(['First']);
});

test('playing a saved list queues the rest of it, and songs that started are recently played', async () => {
  saveVisit(1, { favorites: [ONE, TWO] });
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);

  click(/^Old a/);
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 1 }));
  act(() => player.events.onStateChange({ data: 0 }));
  await waitFor(() => expect(player.played).toEqual([ONE, TWO]));
  expect(loadLibrary().recent).toEqual([ONE]);
  act(() => player.events.onStateChange({ data: 1 }));

  expect(loadLibrary().recent).toEqual([TWO, ONE]);

  click('Favorite');
  expect(loadLibrary().favorites).toEqual([ONE]);
});

test('a playlist can be put in order, renamed, and deleted', async () => {
  saveVisit(1, {
    playlists: [{ id: 'mix', name: 'Mix', videoIds: [ONE, TWO, THREE] }],
  });
  window.history.replaceState(null, '', '/?library=mix');
  render(<App />);

  click('Edit');
  click('Move Old a down');
  expect(titles()).toEqual(['Old b', 'Old a', 'Old c']);
  expect(screen.getByRole('button', { name: 'Move Old a down' })).toHaveFocus();
  click('Move Old a down');
  expect(titles()).toEqual(['Old b', 'Old c', 'Old a']);
  expect(screen.getByRole('button', { name: 'Move Old a up' })).toHaveFocus();
  click('Remove Old c');
  expect(titles()).toEqual(['Old b', 'Old a']);
  expect(screen.getByRole('button', { name: 'Remove Old a' })).toHaveFocus();
  click('Undo');
  expect(titles()).toEqual(['Old b', 'Old c', 'Old a']);
  click('Remove Old c');

  const field = screen.getByRole('textbox', { name: 'Name of the playlist' });
  userEvent.clear(field);
  userEvent.type(field, 'New Mix{enter}');
  expect(screen.getByRole('heading', { name: 'New Mix' })).toBeInTheDocument();

  window.confirm = jest.fn(() => true);
  click('Delete playlist');
  expect(screen.getByRole('heading', { name: 'Library' })).toHaveFocus();
  expect(loadLibrary()).toEqual(emptyLibrary);
});

test('old details are refreshed in every list, and deleted videos leave them', async () => {
  saveVisit(21, {
    favorites: [ONE, TWO],
    playlists: [{ id: 'mix', name: 'Mix', videoIds: [TWO, ONE] }],
  });
  respond(200, [], [], [track(ONE, 'New a')]);
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  expect(titles()).toEqual(['Old a', 'Old b']);

  await waitFor(() => expect(titles()).toEqual(['New a']));

  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch).toHaveBeenCalledWith(`/api/tracks?ids=${ONE},${TWO}`);
  expect(loadLibrary().playlists[0].videoIds).toEqual([ONE]);
});

test('details that are too old are not shown, and a failed refresh keeps the lists', async () => {
  saveVisit(31, { favorites: [ONE, TWO] });
  respond(503);
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  expect(screen.queryByText('Old a')).not.toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    '2 songs could not be loaded.'
  );
  expect(global.fetch).toHaveBeenCalledTimes(1);

  respond(200, [], [], [track(ONE, 'New a'), track(TWO, 'New b')]);
  click('Try again');

  await waitFor(() => expect(titles()).toEqual(['New a', 'New b']));
});

test('a large library is refreshed 50 videos at a time', async () => {
  const ids = Array.from({ length: 120 }, (_, i) =>
    `video${i}`.padEnd(11, 'x')
  );
  window.localStorage.setItem(
    'snyder-library',
    JSON.stringify({ favorites: ids })
  );
  respond(
    200,
    [],
    [],
    ids.map((id) => track(id, id))
  );
  render(<App />);

  await waitFor(() =>
    expect(Object.keys(loadLibrary().details)).toHaveLength(120)
  );

  expect(global.fetch).toHaveBeenCalledTimes(3);
  expect(loadLibrary().favorites).toEqual(ids);
});

test('the link of a playlist opens it in another browser, where it can be saved', async () => {
  saveVisit(1, {
    playlists: [{ id: 'mix', name: 'Rock & Roll #1', videoIds: [TWO, ONE] }],
  });
  const writeText = jest.fn().mockResolvedValue();
  Object.assign(navigator, { clipboard: { writeText } });
  window.history.replaceState(null, '', '/?library=mix');
  const { unmount } = render(<App />);
  click('Copy link');
  expect(await screen.findByText(/Link copied/)).toBeInTheDocument();
  unmount();

  resetPage(writeText.mock.calls[0][0]);
  respond(200, [], [], [track(TWO, 'Second'), track(ONE, 'First')]);
  render(<App />);
  expect(
    screen.getByRole('heading', { name: 'Rock & Roll #1' })
  ).toBeInTheDocument();
  userEvent.click(
    await screen.findByRole('button', { name: 'Save to the library' })
  );

  expect(window.location.search).toMatch(/^\?library=\w+$/);
  expect(titles()).toEqual(['Second', 'First']);
  expect(loadLibrary().playlists[0].name).toBe('Rock & Roll #1');
});

test('a link with broken or repeated video IDs keeps the valid ones', () => {
  expect(
    readPlaylistLink(`#playlist=&songs=${ONE},short,${ONE},<script>12,${TWO}`)
  ).toEqual({ name: 'Shared Playlist', videoIds: [ONE, TWO] });
  expect(readPlaylistLink('#playlist=Cut')).toEqual({
    name: 'Cut',
    videoIds: [],
  });
  expect(readPlaylistLink('#story')).toBeNull();
  expect(
    readPlaylistLink(new URL(buildPlaylistLink('100% + "é"', [ONE])).hash).name
  ).toBe('100% + "é"');
});

test('lists still work when the browser does not save them, and the visitor is told', async () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Blocked');
  });
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Full');
  });
  respond(200, [track(ONE, 'First')]);
  render(<App />);
  search('song');
  userEvent.click(
    await screen.findByRole('button', { name: 'Add First to a list' })
  );
  click('Favorites');

  expect(screen.getByText(/does not let Snyder save/)).toBeInTheDocument();
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  userEvent.click(screen.getByRole('link', { name: 'Library' }));
  expect(
    screen.getByRole('link', { name: 'Favorites 1 song' })
  ).toBeInTheDocument();
});

test('a change in another tab appears in this one', () => {
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  expect(
    screen.getByRole('heading', { name: 'No Favorites Yet' })
  ).toBeInTheDocument();

  saveVisit(1, { favorites: [ONE] });
  act(() => {
    window.dispatchEvent(new Event('storage'));
  });

  expect(titles()).toEqual(['Old a']);
});

test('everything can be deleted', () => {
  saveVisit(1, { favorites: [ONE], recent: [TWO] });
  window.localStorage.setItem('snyder-searches', '["song"]');
  window.history.replaceState(null, '', '/?library');
  render(<App />);
  click('Play Favorites');
  expect(screen.getByLabelText('Now playing')).toBeInTheDocument();
  expect(window.localStorage.getItem('snyder-queue')).toMatch('Old a');

  window.confirm = jest.fn(() => false);
  click('Delete everything');
  expect(loadLibrary().favorites).toEqual([ONE]);

  window.confirm = jest.fn(() => true);
  click('Delete everything');
  expect(loadLibrary()).toEqual(emptyLibrary);
  expect(screen.queryByLabelText('Now playing')).not.toBeInTheDocument();
  expect(window.localStorage).toHaveLength(0);
});

test('the 50 last songs are kept, each one once, and unused details are forgotten', () => {
  const play = (library, i) =>
    libraryReducer(library, { type: 'played', track: track(`v${i}`, `${i}`) });
  let library = emptyLibrary;
  for (let i = 0; i < 60; i += 1) library = play(library, i);
  library = play(library, 30);

  expect(library.recent).toHaveLength(50);
  expect(library.recent.slice(0, 2)).toEqual(['v30', 'v59']);
  expect(Object.keys(library.details)).toHaveLength(50);
});

test('an old copy of a song from the queue does not replace newer details', () => {
  const library = libraryReducer(emptyLibrary, {
    type: 'played',
    track: { ...track(ONE, 'New'), fetchedAt: 2000 },
  });

  const next = libraryReducer(library, {
    type: 'toggle',
    list: 'favorites',
    track: { ...track(ONE, 'Old'), fetchedAt: 1000 },
  });

  expect(next.details[ONE].title).toBe('New');
  expect(next.favorites).toEqual([ONE]);
});

test('shuffle plays every song of a list once', async () => {
  saveVisit(1, { favorites: [ONE, TWO, THREE] });
  window.history.replaceState(null, '', '/?library=favorites');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  render(<App />);

  click('Shuffle');
  await act(async () => {});
  click('Next');
  click('Next');

  await waitFor(() => expect(player.played).toEqual([TWO, THREE, ONE]));
});

test('saved songs still play when their names can never be loaded again', async () => {
  saveVisit(31, { favorites: [ONE, TWO] });
  respond(503);
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  await screen.findByRole('alert');
  expect(titles()).toEqual(['Song 1', 'Song 2']);
  expect(window.localStorage.getItem('snyder-library')).not.toMatch('Old a');

  click(/^Song 1/);
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 1 }));

  expect(player.played).toEqual([ONE]);
  expect(loadLibrary().recent).toEqual([ONE]);
  expect(loadLibrary().details).toEqual({});
});

test('an empty answer for many videos does not empty the lists', async () => {
  const ids = Array.from({ length: 6 }, (_, i) => `video${i}`.padEnd(11, 'x'));
  window.localStorage.setItem(
    'snyder-library',
    JSON.stringify({ favorites: ids })
  );
  respond(200);
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(loadLibrary().favorites).toEqual(ids);
});

test('the refresh is tried again when the page wakes up', async () => {
  saveVisit(21, { favorites: [ONE] });
  respond(503);
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
  await act(async () => {});

  respond(200, [], [], [track(ONE, 'New a')]);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await waitFor(() => expect(titles()).toEqual(['New a']));
});

test('a link that is pasted into the search bar opens the playlist in its order', async () => {
  respond(200, [], [], [track(ONE, 'First'), track(TWO, 'Second')]);
  render(<App />);

  search(buildPlaylistLink('Mix', [TWO, ONE]));

  expect(screen.getByRole('heading', { name: 'Mix' })).toHaveFocus();
  await screen.findByText('First');
  expect(titles()).toEqual(['Second', 'First']);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('taking a song out of the list that is open moves the focus to the list, and undo brings it back', () => {
  saveVisit(1, { favorites: [ONE, TWO] });
  window.history.replaceState(null, '', '/?library=favorites');
  render(<App />);
  click('Change the lists of Old a');
  click('Favorites');

  expect(titles()).toEqual(['Old b']);
  expect(within(screen.getByRole('main')).getByRole('list')).toHaveFocus();
  click('Undo');
  expect(titles()).toEqual(['Old a', 'Old b']);
});

test('a long name with an emoji at its end stays valid', () => {
  const name = 'x'.repeat(59);
  const shared = readPlaylistLink(
    new URL(buildPlaylistLink(`${name}\u{1F3B5}more`, [ONE])).hash
  );

  expect(shared.name).toBe(`${name}\u{1F3B5}`);
  expect(() => buildPlaylistLink(shared.name, [ONE])).not.toThrow();
});

test('the newest favorite comes first, and a playlist keeps its order', () => {
  const add = (library, list, id) =>
    libraryReducer(library, { type: 'toggle', list, track: track(id, id) });
  let library = libraryReducer(emptyLibrary, {
    type: 'createPlaylist',
    id: 'mix',
    name: 'Mix',
    tracks: [],
  });
  [ONE, TWO].forEach((id) => {
    library = add(add(library, 'favorites', id), 'mix', id);
  });

  expect(library.favorites).toEqual([TWO, ONE]);
  expect(library.playlists[0].videoIds).toEqual([ONE, TWO]);
});

test('the visitor is told how many songs YouTube no longer offers', async () => {
  // The third song was only played, so nobody misses it in a list
  saveVisit(21, {
    favorites: [ONE, TWO],
    recent: [THREE],
    playlists: [{ id: 'mix', name: 'Mix', videoIds: [TWO] }],
  });
  respond(200, [], [], [track(ONE, 'New a')]);
  render(<App />);

  expect(await screen.findByText(/^1 song left your lists/)).toBeVisible();
  click('Dismiss');
  expect(screen.queryByText(/left your lists/)).not.toBeInTheDocument();
  expect(loadLibrary().removedCount).toBe(0);
});

test('a backup brings the lists back and joins them with what is there', () => {
  const lists = {
    favorites: [ONE, TWO],
    playlists: [
      { id: 'mix', name: 'Mix', videoIds: [ONE, THREE] },
      { id: 'new', name: 'Gym', videoIds: [TWO] },
    ],
  };
  const backup = readBackup(buildBackup({ ...emptyLibrary, ...lists }));

  const library = libraryReducer(
    {
      ...emptyLibrary,
      favorites: [TWO],
      playlists: [{ id: 'old', name: 'Mix', videoIds: [TWO, ONE] }],
    },
    { type: 'restore', id: 'x', backup }
  );

  expect(library.favorites).toEqual([TWO, ONE]);
  expect(library.playlists).toEqual([
    { id: 'old', name: 'Mix', videoIds: [TWO, ONE, THREE] },
    { id: 'x-1', name: 'Gym', videoIds: [TWO] },
  ]);
});

test('two playlists of a backup that share a name stay apart', () => {
  const backup = {
    favorites: [],
    playlists: [
      { name: 'Gym', videoIds: [ONE] },
      { name: 'Gym', videoIds: [TWO] },
    ],
  };
  const restore = (library, id) =>
    libraryReducer(library, { type: 'restore', id, backup });

  const once = restore(emptyLibrary, 'x');
  const twice = restore(once, 'y');

  expect(once.playlists.map(({ videoIds }) => videoIds)).toEqual([
    [ONE],
    [TWO],
  ]);
  expect(twice.playlists).toEqual(once.playlists);
});

test('the library page saves a backup file and restores one', async () => {
  saveVisit(1, { favorites: [ONE] });
  respond(200, [], [], [track(FOUR, 'Fourth')]);
  window.history.replaceState(null, '', '/?library');
  const { createObjectURL, revokeObjectURL } = URL;
  URL.createObjectURL = jest.fn(() => 'blob:backup');
  URL.revokeObjectURL = jest.fn();
  const download = jest
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {});
  render(<App />);

  click('Save a backup');
  expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
  expect(download).toHaveBeenCalledTimes(1);

  const text = buildBackup({ ...emptyLibrary, favorites: [FOUR] });
  const file = new File([text], 'snyder-library.json');
  file.text = async () => text; // This version of jsdom has no such method
  userEvent.upload(screen.getByLabelText('Backup file'), file);

  await waitFor(() =>
    expect(loadLibrary().details[FOUR]?.title).toBe('Fourth')
  );
  expect(loadLibrary().favorites).toEqual([ONE, FOUR]);
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

test('the saved queue drops songs whose details are too old to keep', () => {
  const save = (...ages) =>
    window.localStorage.setItem(
      'snyder-queue',
      JSON.stringify({
        index: 0,
        tracks: ages.map((days, i) => ({
          ...track([ONE, TWO][i], `Song ${i}`),
          fetchedAt: Date.now() - days * DAY,
        })),
      })
    );

  save(29, 31);
  expect(loadQueue().tracks.map(({ videoId }) => videoId)).toEqual([ONE]);

  save(31, 1);
  expect(loadQueue()).toBeNull();
  expect(window.localStorage.getItem('snyder-queue')).toBeNull();
});

test('music in another tab does not ask for the names again', async () => {
  saveVisit(24, { favorites: [ONE] });
  respond(503);
  render(<App />);
  await act(async () => {});
  expect(global.fetch).toHaveBeenCalledTimes(1);

  await act(async () => {
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'snyder-position' })
    );
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'snyder-library' })
    );
  });

  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('a file that is not a backup is refused, and a damaged one keeps what is valid', () => {
  expect(readBackup('not a file')).toBeNull();
  expect(readBackup('{"favorites": []}')).toBeNull();
  expect(
    readBackup(
      JSON.stringify({
        app: 'Snyder',
        favorites: [ONE, 7, '<script>'],
        playlists: [null, { name: 'Mix', videoIds: 'x' }, { videoIds: [ONE] }],
      })
    )
  ).toEqual({ favorites: [ONE], playlists: [{ name: 'Mix', videoIds: [] }] });
});

test.each([
  ['7'],
  ['{"favorites": 5, "details": 3, "playlists": [null, {"id": "x"}]}'],
  ['{"details": {"aaaaaaaaaaa": null, "bbbbbbbbbbb": {"title": 4}}}'],
])('a broken saved library does not stop the app: %s', (saved) => {
  window.localStorage.setItem('snyder-library', saved);
  render(<App />);

  expect(screen.getByRole('searchbox')).toBeInTheDocument();
  expect(loadLibrary()).toEqual(emptyLibrary);
});

test('a visitor with songs finds them on the home page, in an order that stays', async () => {
  saveVisit(1, { recent: [ONE, TWO], favorites: [THREE] });
  render(<App />);
  const names = () =>
    [...document.querySelectorAll('.covers .trackTitle')].map(
      (title) => title.textContent
    );
  expect(names()).toEqual(['Old a', 'Old b']);

  click('Old b');
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 1 }));

  expect(loadLibrary().recent).toEqual([TWO, ONE]);
  expect(names()).toEqual(['Old a', 'Old b']);
});

test('only a returning visitor finds songs to try on the home page, without the ones they know', async () => {
  const { unmount } = render(<App />);
  const names = () =>
    [...document.querySelectorAll('.songRow .trackTitle')].map(
      (title) => title.textContent
    );
  expect(names()).toEqual([]);
  unmount();

  const [known, ...others] = handPicked;
  saveVisit(1, { recent: [ONE], favorites: [known.videoId] });
  respond(200, [], [], [known]);
  render(<App />);
  const row = others.map(({ title }) => title);
  expect(names()).toEqual(row);

  userEvent.click(document.querySelectorAll('.songRow .songCover')[1]);
  await act(async () => {});
  reportState(1);

  expect(player.played).toEqual([others[1].videoId]);
  expect(loadLibrary().recent).toEqual([others[1].videoId, ONE]);
  expect(names()).toEqual(row);
});

test('the search bar finds saved songs while the visitor types', async () => {
  saveVisit(1, { favorites: [ONE, TWO] });
  render(<App />);

  userEvent.type(screen.getByRole('searchbox'), 'OLD b');
  click('Old b');
  await act(async () => {});

  expect(player.played).toEqual([TWO]);
});

test('when search does not work, saved songs that match come first', async () => {
  saveVisit(1, { favorites: [ONE, TWO] });
  respond(503);
  render(<App />);

  search('old b');

  expect(
    await screen.findByRole('heading', { name: 'From Your Library' })
  ).toBeInTheDocument();
  expect(titles()[0]).toBe('Old b');
});

test('when search does not work, every song of the visitor is offered once and stays in its place', async () => {
  saveVisit(1, {
    recent: [TWO],
    favorites: [ONE, TWO],
    playlists: [{ id: 'mix', name: 'Mix', videoIds: [ONE, THREE] }],
  });
  respond(503);
  render(<App />);
  search('new song');
  await screen.findByRole('heading', { name: 'Songs to Try' });

  const offered = () =>
    [...document.querySelectorAll('.results section')].map((section) => [
      section.querySelector('h2').textContent,
      section.querySelector('.trackTitle').textContent,
    ]);
  const lists = [
    ['Recently Played', 'Old b'],
    ['Favorites', 'Old a'],
    ['Mix', 'Old c'],
    ['Songs to Try', handPicked[0].title],
  ];
  expect(offered()).toEqual(lists);
  expect(titles()).toHaveLength(3 + 5);

  click(new RegExp(`^${handPicked[0].title}`));
  await act(async () => {});
  reportState(1);

  expect(loadLibrary().recent).toHaveLength(2);
  expect(offered()).toEqual(lists);
});
