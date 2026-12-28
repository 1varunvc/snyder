// player/useYouTubePlayer.js
import { useEffect, useRef, useState } from 'react';

// YouTube asks apps to limit tracking for videos that are made for kids. Its privacy mode is a player on another
// address. A video whose audience is not known is played there as well.
const HOST = 'https://www.youtube.com';
const PRIVATE_HOST = 'https://www.youtube-nocookie.com';

// An extension can block the player without any error, so a player that takes longer than this counts as blocked
const READY_WITHIN = 10000;

let apiPromise;
let script;

// Load the YouTube IFrame API once. It calls a global function when it is ready.
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);

  apiPromise =
    apiPromise ||
    new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => reject(new Error('The player did not load'));
      document.body.appendChild(script);
    });
  return apiPromise;
}

// Without this, a new attempt would wait for the script that already failed
function forgetYouTubeApi() {
  if (script) script.remove();
  script = null;
  apiPromise = null;
  // The script declares both as variables, which cannot be deleted
  window.YT = undefined;
  window.YTConfig = undefined;
}

// The states of the YouTube player that matter here. The others are steps on the way to these.
const STATUS = { 0: 'ended', 1: 'playing', 2: 'paused' };

/**
 * Play a track in a YouTube player and follow its progress.
 * @param {object} track - The track to play.
 * @param {number} playId - A new number starts the track, also if it is the one that played before.
 * @param {number} startAt - Where the track starts, in seconds.
 * @param {{volume: number, isMuted: boolean}} settings - The volume.
 * @returns {object} `mountRef` for the element that holds the player, the state of the player, and its controls.
 */
export default function useYouTubePlayer(
  track,
  playId,
  startAt,
  { volume, isMuted }
) {
  const mountRef = useRef(null);
  const [player, setPlayer] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [playback, setPlayback] = useState({ playId: null });
  const [time, setTime] = useState({ current: startAt, duration: 0 });

  // The status belongs to one start, so a track does not begin with the status of the last one or of its own last time
  const isReported = playback.playId === playId;
  const status = isReported ? playback.status : 'loading';
  const isPlaying = status === 'playing';

  // The player is created rarely, so it reads the latest values from here
  const latest = useRef();
  latest.current = { track, playId, startAt, volume, isMuted };
  const loadedId = useRef(null);
  const target = useRef(null); // The position that was asked for last

  const host = track.isMadeForKids === false ? HOST : PRIVATE_HOST;

  useEffect(() => {
    const mount = mountRef.current;
    let isRemoved = false;
    let created;

    setIsBlocked(false);
    const timer = setTimeout(() => setIsBlocked(true), READY_WITHIN);

    loadYouTubeApi()
      .then((YT) => {
        if (isRemoved) return;

        // YouTube replaces this element with its iframe, so React must not own it
        const element = document.createElement('div');
        mount.appendChild(element);

        const report = (newStatus, code) =>
          !isRemoved &&
          setPlayback({ playId: loadedId.current, status: newStatus, code });

        const start = latest.current;
        loadedId.current = start.playId;
        setTime({ current: start.startAt, duration: 0 });
        created = new YT.Player(element, {
          host,
          videoId: start.track.videoId,
          playerVars: {
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            start: start.startAt,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (isRemoved) return;
              clearTimeout(timer);
              setIsBlocked(false);
              setPlayer(created);
            },
            onStateChange: ({ data }) => STATUS[data] && report(STATUS[data]),
            onError: ({ data }) => report('failed', data),
          },
        });
      })
      .catch(() => !isRemoved && setIsBlocked(true));

    return () => {
      isRemoved = true;
      clearTimeout(timer);
      if (created) created.destroy();
      // The next player starts the latest track itself, so nothing may load it into this one
      loadedId.current = latest.current.playId;
      target.current = null;
      mount.replaceChildren();
      setPlayer(null);
    };
  }, [host, attempt]);

  useEffect(() => {
    if (!player) return;
    player.setVolume(volume);
    if (isMuted) player.mute();
    else player.unMute();
  }, [player, volume, isMuted]);

  // Load the next track into the same player
  useEffect(() => {
    if (loadedId.current === playId) return;
    // Without a player the time has to change as well, or the position of the last track is saved for this one
    setTime({ current: startAt, duration: 0 });
    if (!player) return;
    loadedId.current = playId;
    target.current = null;
    player.loadVideoById(track.videoId, startAt);
  }, [player, track, playId, startAt]);

  // The API has no progress event, so the time is read twice a second
  useEffect(() => {
    if (!player || !isPlaying) return undefined;
    const timer = setInterval(() => {
      const current = player.getCurrentTime();

      // Right after a jump the player still reports the old position, which would move the handle back for a moment
      if (target.current) {
        const { seconds, until } = target.current;
        if (Math.abs(current - seconds) > 2 && Date.now() < until) return;
        target.current = null;
      }
      setTime({ current, duration: player.getDuration() });
    }, 500);
    return () => clearInterval(timer);
  }, [player, isPlaying]);

  const seekTo = (seconds) => {
    target.current = { seconds, until: Date.now() + 3000 };
    setTime((previous) => ({ ...previous, current: seconds }));
    player.seekTo(seconds, true);
  };

  return {
    mountRef,
    isReady: Boolean(player),
    isBlocked,
    status,
    errorCode: isReported ? playback.code : undefined,
    isPlaying,
    time,
    togglePlay: () => (isPlaying ? player.pauseVideo() : player.playVideo()),
    seekTo,
    replay: () => {
      seekTo(0);
      player.playVideo();
    },
    retry: () => {
      forgetYouTubeApi();
      setAttempt((previous) => previous + 1);
    },
  };
}
