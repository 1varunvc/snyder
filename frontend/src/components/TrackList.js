// components/TrackList.js
import { useEffect, useRef, useState } from 'react';
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';
import SaveMenu from './SaveMenu';

/**
 * A list of tracks. Choosing one plays it and queues the tracks below it.
 */
export default function TrackList({ tracks }) {
  const { tracks: queued, index, dispatch, isPlaying } = useQueue();
  const [openId, setOpenId] = useState(null);
  const listRef = useRef(null);
  const playingId = queued[index]?.videoId;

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
      {tracks.map((track, i) => {
        const isOpen = track.videoId === openId;
        const isCurrent = track.videoId === playingId;
        return (
          <li
            key={track.videoId}
            className={isCurrent ? 'track isCurrent' : 'track'}
          >
            <button
              type="button"
              className="trackPlay"
              aria-current={isCurrent || undefined}
              onClick={() => dispatch({ type: 'play', tracks, index: i })}
            >
              <img src={track.thumbnails.medium?.url} alt="" loading="lazy" />
              <span className="trackInfo">
                <span className="trackTitle">{track.title}</span>
                <span className="trackDetails">
                  {isCurrent && (
                    <span
                      className={isPlaying ? 'equalizer isMoving' : 'equalizer'}
                    />
                  )}
                  {[track.channelTitle, track.videoYear]
                    .filter(Boolean)
                    .join(' \u2022 ')}
                </span>
              </span>
            </button>
            <button
              type="button"
              className="iconButton saveToggle"
              aria-label={`Add ${track.title} to a list`}
              aria-expanded={isOpen}
              title="Add to a list"
              onClick={() => setOpenId(isOpen ? null : track.videoId)}
            >
              <Icon name="add" />
            </button>
            {isOpen && <SaveMenu track={track} onClose={closeMenu} />}
          </li>
        );
      })}
    </ul>
  );
}
