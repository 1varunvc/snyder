// components/NowPlaying.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import useYouTubePlayer from '../player/useYouTubePlayer';
import useShortcut from '../useShortcut';
import Icon from './Icon';

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/**
 * The player, its controls, and the tracks that are up next.
 * YouTube requires the video to stay visible, so nothing covers or hides it.
 */
export default function NowPlaying() {
  const { tracks, index, skippedTitle, dispatch, setIsPlaying } = useQueue();
  const { library, change } = useLibrary();
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const queueHeadingRef = useRef(null);

  const track = tracks[index];
  const upNext = tracks.slice(index + 1);
  const goTo = (position) => dispatch({ type: 'goTo', index: position });

  const player = useYouTubePlayer(track);

  // Move on when a track is over. After the last one, this waits until a track is added.
  const hasNext = upNext.length > 0;
  useEffect(() => {
    if (!hasNext) return;
    if (player.status === 'ended') dispatch({ type: 'goTo', index: index + 1 });
    if (player.status === 'failed') dispatch({ type: 'skip' });
  }, [player.status, hasNext, index, dispatch]);

  // A track counts as recently played once it starts
  const isStarted = player.isPlaying;
  useEffect(() => {
    if (isStarted) change({ type: 'played', track });
  }, [isStarted, track, change]);

  // The lists mark the current song and show whether it plays
  useEffect(() => setIsPlaying(isStarted), [isStarted, setIsPlaying]);

  useShortcut(' ', () => player.isReady && player.togglePlay());

  // The button that was pressed disappears with its track, so the focus moves to the heading above it
  const remove = (key) => {
    dispatch({ type: 'remove', key });
    queueHeadingRef.current.focus();
  };

  useEffect(() => {
    document.title = `${track.title} | Snyder`;
  }, [track.title]);

  return (
    <aside className="nowPlaying" aria-label="Now playing">
      <div className="video" ref={player.mountRef} />

      <div className="controls">
        <div className="nowPlayingHeader">
          <div className="trackInfo">
            <p className="nowPlayingTitle">{track.title}</p>
            <p className="trackDetails">{track.channelTitle}</p>
          </div>
          <button
            type="button"
            className="iconButton favorite"
            aria-label="Favorite"
            aria-pressed={library.favorites.includes(track.videoId)}
            title="Favorite"
            onClick={() => change({ type: 'toggle', list: 'favorites', track })}
          >
            <Icon name="heart" />
          </button>
          <button
            type="button"
            className="queueToggle"
            aria-expanded={isQueueOpen}
            onClick={() => setIsQueueOpen(!isQueueOpen)}
          >
            Up next ({upNext.length})
          </button>
        </div>

        <div className="seek">
          <span>{formatTime(player.time.current)}</span>
          <input
            type="range"
            aria-label="Position in the song"
            min="0"
            max={Math.max(1, Math.floor(player.time.duration))}
            value={Math.floor(player.time.current)}
            disabled={!player.isReady}
            onChange={(event) => player.seekTo(Number(event.target.value))}
          />
          <span>{formatTime(player.time.duration)}</span>
        </div>

        <div className="buttons">
          <button
            type="button"
            className="iconButton"
            aria-label="Previous"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <Icon name="previous" />
          </button>
          <button
            type="button"
            className="iconButton playButton"
            aria-label={player.isPlaying ? 'Pause' : 'Play'}
            disabled={!player.isReady}
            onClick={player.togglePlay}
          >
            <Icon name={player.isPlaying ? 'pause' : 'play'} />
          </button>
          <button
            type="button"
            className="iconButton"
            aria-label="Next"
            disabled={!upNext.length}
            onClick={() => goTo(index + 1)}
          >
            <Icon name="next" />
          </button>
          <input
            type="range"
            className="volume"
            aria-label="Volume"
            min="0"
            max="100"
            defaultValue="100"
            disabled={!player.isReady}
            onChange={(event) => player.setVolume(Number(event.target.value))}
          />
        </div>

        <p className="notice skipped" role="status">
          {skippedTitle &&
            `"${skippedTitle}" cannot be played on other sites, so it was skipped.`}
        </p>
      </div>

      <section className={isQueueOpen ? 'queue isOpen' : 'queue'}>
        <h2 ref={queueHeadingRef} tabIndex={-1}>
          Up Next
        </h2>
        {upNext.length ? (
          <ol>
            {upNext.map((next, i) => (
              <li key={next.key} className="track">
                <button
                  type="button"
                  className="trackPlay"
                  onClick={() => goTo(index + 1 + i)}
                >
                  <span className="trackInfo">
                    <span className="trackTitle">{next.title}</span>
                    <span className="trackDetails">{next.channelTitle}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="iconButton"
                  aria-label={`Remove ${next.title} from the queue`}
                  title="Remove from the queue"
                  onClick={() => remove(next.key)}
                >
                  <Icon name="remove" />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="notice">
            Nothing yet. Add a song with its plus button.
          </p>
        )}
      </section>
    </aside>
  );
}
