// testHelpers.js
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export const track = (videoId, title) => ({
  videoId,
  title,
  channelTitle: 'Artist',
  videoYear: 2024,
  isMadeForKids: false,
  thumbnails: { medium: { url: `https://i.ytimg.com/vi/${videoId}.jpg` } },
});

// Stands in for the YouTube player and records what it was asked to play
export const player = {
  played: [],
  calls: [],
  events: {},
  options: null,
  time: 0,
};

/** Report a state as YouTube does. 0 is ended, 1 is playing, and 2 is paused. */
export const reportState = (data) =>
  act(() => player.events.onStateChange({ data }));

class FakePlayer {
  constructor(element, options) {
    player.events = options.events;
    player.options = options;
    player.played = [options.videoId];
    player.calls = [];
    player.time = 0;
    Promise.resolve().then(() => act(() => options.events.onReady()));
  }

  // The real player fails like this too, since its frame is gone
  loadVideoById(videoId) {
    if (this.isDestroyed) throw new Error('The player was destroyed');
    player.played.push(videoId);
  }

  playVideo() {
    player.calls.push('play');
  }

  pauseVideo() {
    player.calls.push('pause');
  }

  seekTo(seconds) {
    player.calls.push(`seek ${seconds}`);
  }

  setVolume(volume) {
    player.volume = volume;
  }

  mute() {
    player.isMuted = true;
  }

  unMute() {
    player.isMuted = false;
  }

  getCurrentTime() {
    return player.time;
  }

  getDuration() {
    return 200;
  }

  destroy() {
    this.isDestroyed = true;
  }
}

/**
 * Answer the requests of the app. `tracks` are the videos that still exist on YouTube, and `fetchedAt` is when YouTube
 * sent the results of a search.
 */
export const respond = (
  status,
  audios = [],
  videos = [],
  tracks = [],
  fetchedAt = Date.now()
) => {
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
          : { youtube: { tracks: { audios, videos }, fetchedAt } },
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
  window.sessionStorage.clear();
  window.scrollTo = jest.fn();
  window.YT = { Player: FakePlayer };
};
