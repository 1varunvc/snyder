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

// The states of the YouTube player that matter here. The others are steps on the way to these.
const STATUS = { 0: 'ended', 1: 'playing', 2: 'paused' };

/**
 * Play a track in a YouTube player and follow its progress.
 * @param {object} track - The track to play. A new `key` starts a new track.
 * @returns {object} `mountRef` for the element that holds the player, the state of the player, and its controls.
 */
export default function useYouTubePlayer(track) {
  const mountRef = useRef(null);
  const [player, setPlayer] = useState(null);
  const [playback, setPlayback] = useState({ key: null, status: null });
  const [time, setTime] = useState({ current: 0, duration: 0 });

  // The status belongs to one track, so a new track does not start with the status of the last one
  const status = playback.key === track.key ? playback.status : 'loading';
  const isPlaying = status === 'playing';

  // The player is created once, so it reads the latest track from here
  const latestTrack = useRef();
  latestTrack.current = track;
  const loadedKey = useRef(null);

  useEffect(() => {
    let isRemoved = false;
    let created;

    loadYouTubeApi().then((YT) => {
      if (isRemoved) return;

      // YouTube replaces this element with its iframe, so React must not own it
      const element = document.createElement('div');
      mountRef.current.appendChild(element);

      const report = (newStatus) =>
        setPlayback({ key: loadedKey.current, status: newStatus });

      loadedKey.current = latestTrack.current.key;
      created = new YT.Player(element, {
        videoId: latestTrack.current.videoId,
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => !isRemoved && setPlayer(created),
          onStateChange: ({ data }) => STATUS[data] && report(STATUS[data]),
          // Some owners do not allow their videos on other sites
          onError: () => report('failed'),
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
    status,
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
