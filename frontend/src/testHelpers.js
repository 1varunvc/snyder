// testHelpers.js
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export const track = (videoId, title) => ({
  videoId,
  title,
  channelTitle: 'Artist',
  videoYear: 2024,
  thumbnails: { medium: { url: `https://i.ytimg.com/vi/${videoId}.jpg` } },
});

// Stands in for the YouTube player and records what it was asked to play
export const player = { played: [], calls: [], events: {} };

class FakePlayer {
  constructor(element, options) {
    player.events = options.events;
    player.played = [options.videoId];
    player.calls = [];
    Promise.resolve().then(() => act(() => options.events.onReady()));
  }

  loadVideoById(videoId) {
    player.played.push(videoId);
  }

  playVideo() {
    player.calls.push('play');
  }

  pauseVideo() {
    player.calls.push('pause');
  }

  destroy() {}
}

/**
 * Answer the requests of the app. `tracks` are the videos that still exist on YouTube.
 */
export const respond = (status, audios = [], videos = [], tracks = []) => {
  global.fetch = jest.fn(async (address) => {
    const ids = new URLSearchParams(address.split('?')[1]).get('ids');
    return {
      ok: status === 200,
      status,
      json: async () =>
        ids
          ? {
              tracks: tracks.filter(({ videoId }) =>
                ids.split(',').includes(videoId)
              ),
            }
          : { youtube: { tracks: { audios, videos } } },
    };
  });
};

export const search = (text) =>
  userEvent.type(screen.getByRole('searchbox'), `${text}{enter}`);

export const click = (name) =>
  userEvent.click(screen.getByRole('button', { name }));

export const resetPage = (address = '/') => {
  window.history.replaceState(null, '', address);
  window.localStorage.clear();
  window.scrollTo = jest.fn();
  window.YT = { Player: FakePlayer };
};
