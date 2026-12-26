// App.test.js
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const track = (videoId, title) => ({
  videoId,
  title,
  channelTitle: 'Artist',
  videoYear: 2024,
  thumbnails: { medium: { url: `https://i.ytimg.com/vi/${videoId}.jpg` } },
});

// Stands in for the YouTube player and records what it was asked to play
let player;

class FakePlayer {
  constructor(element, options) {
    this.events = options.events;
    this.played = [options.videoId];
    player = this;
    Promise.resolve().then(() => act(() => this.events.onReady()));
  }

  loadVideoById(videoId) {
    this.played.push(videoId);
  }

  destroy() {}
}

const respond = (status, audios = [], videos = []) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: status === 200,
    status,
    json: async () => ({ youtube: { tracks: { audios, videos } } }),
  });
};

const search = (text) =>
  userEvent.type(screen.getByRole('searchbox'), `${text}{enter}`);

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = jest.fn();
  window.YT = { Player: FakePlayer };
});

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
  expect(document.title).toBe('Second | Snyder');
});

test('a song can be added to the queue and removed from it', async () => {
  respond(200, [track('a', 'First')], [track('c', 'Clip')]);
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  userEvent.click(
    screen.getByRole('button', { name: 'Add Clip to the queue' })
  );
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

  expect(await screen.findByText(/Search is resting/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^Believer/ })).toBeInTheDocument();
});

test('a song that is added after the last one has ended starts right away', async () => {
  respond(200, [track('a', 'First')], [track('c', 'Clip')]);
  render(<App />);

  search('song');
  userEvent.click(await screen.findByRole('button', { name: /^First/ }));
  await act(async () => {});
  act(() => player.events.onStateChange({ data: 0 }));
  userEvent.click(
    screen.getByRole('button', { name: 'Add Clip to the queue' })
  );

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
  act(() => player.events.onError());

  expect(await screen.findByText(/"Broken" cannot be played/)).toBeVisible();
  expect(player.played).toEqual(['a', 'b', 'c']);

  userEvent.click(screen.getByRole('button', { name: 'Previous' }));

  await waitFor(() => expect(player.played).toEqual(['a', 'b', 'c', 'a']));
  expect(screen.queryByText(/cannot be played/)).not.toBeInTheDocument();
});

test('searching for the same words again tries again', async () => {
  respond(503);
  render(<App />);
  search('song');
  await screen.findByText(/Search is resting/);

  respond(200, [track('a', 'First')]);
  search('');

  expect(
    await screen.findByRole('button', { name: /^First/ })
  ).toBeInTheDocument();
});
