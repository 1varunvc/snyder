// components/TrackList.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { formatTime } from '../formatTime';
import Icon from './Icon';
import SaveMenu from './SaveMenu';
import SongTitle from './SongTitle';

/**
 * A list of tracks. Choosing one plays it and queues the tracks below it.
 * @param {number} [limit] - How many to show. The others are queued all the same.
 */
export default function TrackList({ tracks, limit }) {
  const { tracks: queued, index, choose, isPlaying } = useQueue();
  const { library } = useLibrary();
  const [openId, setOpenId] = useState(null);
  const listRef = useRef(null);
  const playingId = queued[index]?.videoId;
  const saved = new Set([
    ...library.favorites,
    ...library.playlists.flatMap(({ videoIds }) => videoIds),
  ]);

  // A song can leave the list through its own menu, which takes the focus with it
  const isGone = openId && !tracks.some(({ videoId }) => videoId === openId);
  useEffect(() => {
    if (!isGone) return;
    setOpenId(null);
    listRef.current.focus({ preventScroll: true });
  }, [isGone]);

  // The menu disappears with the focus inside it, so the focus goes back to the button that opened it
  const closeMenu = () => {
    listRef.current.querySelector('[aria-expanded="true"]').focus();
    setOpenId(null);
  };

  return (
    <ul className="trackList" ref={listRef} tabIndex={-1}>
      {tracks.slice(0, limit).map((track, i) => {
        const isOpen = track.videoId === openId;
        const isCurrent = track.videoId === playingId;
        const isSaved = saved.has(track.videoId);
        const closedIcon = isSaved ? 'check' : 'add';
        return (
          <li
            key={track.videoId}
            className={isCurrent ? 'track isCurrent' : 'track'}
          >
            <button
              type="button"
              className="trackPlay"
              aria-current={isCurrent || undefined}
              onClick={() => choose(tracks, i)}
            >
              <span className="cover">
                <img src={track.thumbnails.medium?.url} alt="" loading="lazy" />
                <span className="coverPlay">
                  <Icon name="play" />
                </span>
              </span>
              <span className="trackInfo">
                <span className="trackTitle">
                  <SongTitle track={track} />
                </span>
                <span className="trackDetails">
                  {isCurrent && (
                    <span
                      className={isPlaying ? 'equalizer isMoving' : 'equalizer'}
                    />
                  )}
                  {[
                    track.duration && formatTime(track.duration),
                    track.channelTitle,
                    track.videoYear,
                  ]
                    .filter(Boolean)
                    .join(' \u2022 ')}
                </span>
              </span>
            </button>
            <button
              type="button"
              className={
                isSaved ? 'iconButton saveToggle isSaved' : 'iconButton'
              }
              aria-label={
                isSaved
                  ? `Change the lists of ${track.title}`
                  : `Add ${track.title} to a list`
              }
              aria-expanded={isOpen}
              title={isSaved ? 'Saved' : 'Add to a list'}
              onClick={() => setOpenId(isOpen ? null : track.videoId)}
            >
              <Icon name={isOpen ? 'close' : closedIcon} />
            </button>
            {isOpen && <SaveMenu track={track} onClose={closeMenu} />}
          </li>
        );
      })}
    </ul>
  );
}
