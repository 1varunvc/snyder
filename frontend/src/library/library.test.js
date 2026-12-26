// library/library.test.js
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import {
  click,
  player,
  resetPage,
  respond,
  search,
  track,
} from '../testHelpers';
import { emptyLibrary, libraryReducer } from './libraryReducer';
import { loadLibrary } from './libraryStorage';
import { buildPlaylistLink, readPlaylistLink } from './playlistLink';

const DAY = 24 * 60 * 60 * 1000;
const ONE = 'aaaaaaaaaaa';
const TWO = 'bbbbbbbbbbb';
const THREE = 'ccccccccccc';

// Saves a library as an earlier visit would have left it
const saveVisit = (daysAgo, lists) => {
  const details = Object.fromEntries(
    [ONE, TWO, THREE].map((id) => [
      id,
      {
        title: `Old ${id[0]}`,
        channelTitle: 'Artist',
        videoYear: 2024,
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
  expect(screen.getByText(/Nothing here yet/)).toBeInTheDocument();

  saveVisit(1, { favorites: [ONE] });
  act(() => {
    window.dispatchEvent(new Event('storage'));
  });

  expect(titles()).toEqual(['Old a']);
});

test('everything can be deleted', () => {
  saveVisit(1, { favorites: [ONE], recent: [TWO] });
  window.history.replaceState(null, '', '/?library');
  render(<App />);

  window.confirm = jest.fn(() => false);
  click('Delete everything');
  expect(loadLibrary().favorites).toEqual([ONE]);

  window.confirm = jest.fn(() => true);
  click('Delete everything');
  expect(loadLibrary()).toEqual(emptyLibrary);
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
  saveVisit(24, { favorites: [ONE, TWO] });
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
  click('Add Old a to a list');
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
