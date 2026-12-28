// components/NowPlaying.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { forgetQueue, savePosition, saveQueue } from '../player/savedQueue';
import usePlayerSettings, { REPEAT } from '../player/usePlayerSettings';
import useYouTubePlayer from '../player/useYouTubePlayer';
import useShortcut from '../useShortcut';
import Icon from './Icon';
import PlayerMessage from './PlayerMessage';
import SeekBar from './SeekBar';
import SongTitle from './SongTitle';
import UpNext from './UpNext';

const REPEAT_LABELS = {
  off: 'Repeat is off',
  queue: 'Repeat the queue',
  song: 'Repeat this song',
};

// A press on "Previous" this far into a song goes back to its start, as on other players
const RESTART_AFTER = 3;

/**
 * The player, its controls, and the tracks that are up next.
 * YouTube requires the video to stay visible, so nothing covers or hides it.
 */
export default function NowPlaying() {
  const {
    tracks,
    index,
    playId,
    isChosen,
    startAt,
    skipped,
    dispatch,
    setIsPlaying,
    playerRef,
  } = useQueue();
  const { library, change } = useLibrary();
  const [settings, changeSettings] = usePlayerSettings();
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const asideRef = useRef(null);
  const dockRef = useRef(null);
  const toggleRef = useRef(null);

  const track = tracks[index];
  const hasNext = index + 1 < tracks.length;
  const { repeat } = settings;
  const goTo = (position) => dispatch({ type: 'goTo', index: position });

  const player = useYouTubePlayer(track, playId, startAt, settings);
  playerRef.current = player;
  useEffect(
    () => () => {
      playerRef.current = null;
    },
    [playerRef]
  );

  // Repeating depends on the setting at the moment when a song ends. Changing it later starts nothing.
  const finish = useRef();
  finish.current = () => {
    if (repeat === 'song') player.replay();
    else if (hasNext) return;
    else if (repeat === 'queue') goTo(0);
    else forgetQueue();
  };
  // The last song leaves the queue if it cannot be played, so a queue that repeats does not end there
  const giveUp = useRef();
  giveUp.current = () => {
    if (hasNext || repeat !== 'queue' || index === 0) return;
    dispatch({ type: 'skip', code: player.errorCode });
  };
  useEffect(() => {
    if (player.status === 'ended') finish.current();
    if (player.status === 'failed') giveUp.current();
  }, [player.status]);

  // Move on when a track is over. After the last one, this waits until a track is added.
  const { status, errorCode } = player;
  useEffect(() => {
    if (!hasNext) return;
    if (status === 'ended' && repeat !== 'song') {
      dispatch({ type: 'goTo', index: index + 1 });
    }
    if (status === 'failed') dispatch({ type: 'skip', code: errorCode });
  }, [status, errorCode, hasNext, repeat, index, dispatch]);

  // A track counts as recently played once it starts
  const isStarted = player.isPlaying;
  useEffect(() => {
    if (isStarted) change({ type: 'played', track });
  }, [isStarted, track, change]);

  // The lists mark the current song and show whether it plays
  useEffect(() => {
    setIsPlaying(isStarted);
    return () => setIsPlaying(false);
  }, [isStarted, setIsPlaying]);

  // The next visit can go on from here. Five seconds are close enough, and save most of the writing.
  const isFinished = status === 'ended' && !hasNext;
  useEffect(() => {
    if (!isFinished) saveQueue(tracks, index);
  }, [tracks, index, isFinished]);
  const position = Math.floor(player.time.current / 5) * 5;
  useEffect(() => {
    savePosition(track.videoId, position);
  }, [track.videoId, position]);

  // The page leaves room for the player, whose height changes with its messages
  useEffect(() => {
    if (!window.ResizeObserver) return undefined;
    const page = document.documentElement;
    const observer = new ResizeObserver(([{ target }]) =>
      page.style.setProperty('--playerHeight', `${target.offsetHeight}px`)
    );
    observer.observe(dockRef.current);
    return () => {
      observer.disconnect();
      page.style.removeProperty('--playerHeight');
    };
  }, []);

  // Where the player is at the end of the page, it has to come into view before a chosen song plays
  useEffect(() => {
    const isFixed = getComputedStyle(asideRef.current).position !== 'static';
    if (!isFixed && isChosen) asideRef.current.scrollIntoView();
  }, [playId, isChosen]);

  useShortcut(' ', () => player.isReady && player.togglePlay());

  const closeQueue = (event) => {
    if (event.key !== 'Escape' || !isQueueOpen) return;
    setIsQueueOpen(false);
    toggleRef.current.focus();
  };

  const goBack = () => {
    if (index === 0 || player.time.current > RESTART_AFTER) player.seekTo(0);
    else goTo(index - 1);
  };

  const isOver = isFinished && repeat === 'off';
  const canPlay = player.isReady && status !== 'failed';

  return (
    // The keys of the queue work on every control inside it
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <aside
      id="player"
      className={isStarted ? 'nowPlaying isPlaying' : 'nowPlaying'}
      aria-label="Now playing"
      tabIndex={-1}
      ref={asideRef}
      onKeyDown={closeQueue}
    >
      <div className="dock" ref={dockRef}>
        <div className="video" ref={player.mountRef} />

        <div className="controls">
          <div className="nowPlayingHeader">
            <div className="trackInfo">
              {/* A new key lets the title of every song arrive with its own movement */}
              <p className="nowPlayingTitle" key={playId}>
                <SongTitle track={track} />
              </p>
              <p className="trackDetails">{track.channelTitle}</p>
            </div>
            <button
              type="button"
              className="iconButton favorite"
              aria-label="Favorite"
              aria-pressed={library.favorites.includes(track.videoId)}
              title="Favorite"
              onClick={() =>
                change({ type: 'toggle', list: 'favorites', track })
              }
            >
              <Icon name="heart" />
            </button>
          </div>

          <SeekBar
            time={player.time}
            playId={playId}
            isReady={player.isReady}
            onSeek={player.seekTo}
          />

          <div className="buttons">
            <div className="transport">
              <button
                type="button"
                className="iconButton"
                aria-label="Previous"
                title="Previous"
                disabled={!player.isReady}
                onClick={goBack}
              >
                <Icon name="previous" />
              </button>
              <button
                type="button"
                className="playButton"
                aria-label={player.isPlaying ? 'Pause' : 'Play'}
                disabled={!canPlay}
                onClick={player.togglePlay}
              >
                <Icon name={player.isPlaying ? 'pause' : 'play'} />
              </button>
              <button
                type="button"
                className="iconButton"
                aria-label="Next"
                title="Next"
                disabled={!hasNext}
                onClick={() => goTo(index + 1)}
              >
                <Icon name="next" />
              </button>
              <button
                type="button"
                className={
                  repeat === 'off'
                    ? 'iconButton repeat'
                    : 'iconButton repeat isOn'
                }
                aria-label={REPEAT_LABELS[repeat]}
                title={REPEAT_LABELS[repeat]}
                onClick={() =>
                  changeSettings({
                    repeat:
                      REPEAT[(REPEAT.indexOf(repeat) + 1) % REPEAT.length],
                  })
                }
              >
                <Icon name={repeat === 'song' ? 'repeatSong' : 'repeat'} />
              </button>
            </div>
            <div className="volume">
              <button
                type="button"
                className="iconButton"
                aria-label="Mute"
                aria-pressed={settings.isMuted}
                title={settings.isMuted ? 'Turn the sound on' : 'Mute'}
                onClick={() => changeSettings({ isMuted: !settings.isMuted })}
              >
                <Icon name={settings.isMuted ? 'muted' : 'volume'} />
              </button>
              <input
                type="range"
                className="slider"
                aria-label="Volume"
                min="0"
                max="100"
                value={settings.isMuted ? 0 : settings.volume}
                style={{
                  '--played': `${settings.isMuted ? 0 : settings.volume}%`,
                }}
                onChange={(event) =>
                  changeSettings({
                    volume: Number(event.target.value),
                    isMuted: false,
                  })
                }
              />
            </div>
            <button
              type="button"
              className="queueToggle"
              aria-expanded={isQueueOpen}
              ref={toggleRef}
              onClick={() => setIsQueueOpen(!isQueueOpen)}
            >
              Up next ({tracks.length - index - 1})
              <Icon name={isQueueOpen ? 'down' : 'up'} />
            </button>
          </div>

          <PlayerMessage
            track={track}
            player={player}
            skipped={skipped}
            isOver={isOver}
            onPlayAgain={() => goTo(0)}
          />
        </div>
      </div>

      <UpNext isOpen={isQueueOpen} />
    </aside>
  );
}
