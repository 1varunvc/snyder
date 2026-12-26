// components/NowPlaying.js
import { useEffect, useState } from 'react';
import { useQueue } from '../context/QueueContext';
import useYouTubePlayer from '../player/useYouTubePlayer';
import Icon from './Icon';

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/**
 * The player, its controls, and the tracks that are up next.
 * YouTube requires the video to stay visible, so nothing covers or hides it.
 */
export default function NowPlaying() {
  const { tracks, index, dispatch } = useQueue();
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [wasSkipped, setWasSkipped] = useState(false);

  const track = tracks[index];
  const upNext = tracks.slice(index + 1);
  const goTo = (position) => dispatch({ type: 'goTo', index: position });

  const player = useYouTubePlayer(track, {
    onEnd: () => {
      setWasSkipped(false);
      goTo(index + 1);
    },
    // Some owners do not allow their videos on other sites
    onError: () => {
      setWasSkipped(true);
      goTo(index + 1);
    },
  });

  useEffect(() => {
    document.title = `${track.title} | Snyder`;
  }, [track.title]);

  return (
    <aside className="nowPlaying" aria-label="Now playing">
      <div className="video" ref={player.mountRef} />

      <div className="controls">
        <p className="nowPlayingTitle">{track.title}</p>
        <p className="trackDetails">{track.channelTitle}</p>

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
          <button
            type="button"
            className="queueToggle"
            aria-expanded={isQueueOpen}
            onClick={() => setIsQueueOpen(!isQueueOpen)}
          >
            Up next ({upNext.length})
          </button>
        </div>

        {wasSkipped && (
          <p className="notice" role="status">
            The last video could not be played here.
          </p>
        )}
      </div>

      <section className={isQueueOpen ? 'queue isOpen' : 'queue'}>
        <h2>Up Next</h2>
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
                  onClick={() => dispatch({ type: 'remove', key: next.key })}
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
