// player/useYouTubePlayer.js
import { useEffect, useRef, useState } from 'react';

let apiPromise;

// Load the YouTube IFrame API once. It calls a global function when it is ready.
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);

  apiPromise =
    apiPromise ||
    new Promise((resolve) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(script);
    });
  return apiPromise;
}

const ENDED = 0;
const PLAYING = 1;

/**
 * Play a track in a YouTube player and follow its progress.
 * @param {object} track - The track to play. A new `key` starts a new track.
 * @param {object} handlers - `onEnd` runs when the track ends, and `onError` when it cannot be played.
 * @returns {object} `mountRef` for the element that holds the player, the state of the player, and its controls.
 */
export default function useYouTubePlayer(track, handlers) {
  const mountRef = useRef(null);
  const [player, setPlayer] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState({ current: 0, duration: 0 });

  // The player is created once, so it reads the latest track and handlers from here
  const latest = useRef();
  latest.current = { track, ...handlers };
  const loadedKey = useRef(null);

  useEffect(() => {
    let isRemoved = false;
    let created;

    loadYouTubeApi().then((YT) => {
      if (isRemoved) return;

      // YouTube replaces this element with its iframe, so React must not own it
      const element = document.createElement('div');
      mountRef.current.appendChild(element);

      loadedKey.current = latest.current.track.key;
      created = new YT.Player(element, {
        videoId: latest.current.track.videoId,
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => !isRemoved && setPlayer(created),
          onStateChange: ({ data }) => {
            setIsPlaying(data === PLAYING);
            if (data === ENDED) latest.current.onEnd();
          },
          onError: () => latest.current.onError(),
        },
      });
    });

    return () => {
      isRemoved = true;
      if (created) created.destroy();
      setPlayer(null);
    };
  }, []);

  // Load the next track into the same player
  useEffect(() => {
    if (!player || loadedKey.current === track.key) return;
    loadedKey.current = track.key;
    setTime({ current: 0, duration: 0 });
    player.loadVideoById(track.videoId);
  }, [player, track]);

  // The API has no progress event, so the time is read twice a second
  useEffect(() => {
    if (!player || !isPlaying) return undefined;
    const timer = setInterval(
      () =>
        setTime({
          current: player.getCurrentTime(),
          duration: player.getDuration(),
        }),
      500
    );
    return () => clearInterval(timer);
  }, [player, isPlaying]);

  return {
    mountRef,
    isReady: Boolean(player),
    isPlaying,
    time,
    togglePlay: () => (isPlaying ? player.pauseVideo() : player.playVideo()),
    seekTo: (seconds) => {
      setTime((previous) => ({ ...previous, current: seconds }));
      player.seekTo(seconds, true);
    },
    setVolume: (volume) => player.setVolume(volume),
  };
}
