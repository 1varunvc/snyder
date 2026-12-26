// components/TrackList.js
import { useRef, useState } from 'react';
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';
import SaveMenu from './SaveMenu';

/**
 * A list of tracks. Choosing one plays it and queues the tracks below it.
 */
export default function TrackList({ tracks }) {
  const { tracks: queued, index, dispatch } = useQueue();
  const [openId, setOpenId] = useState(null);
  const listRef = useRef(null);
  const playingId = queued[index]?.videoId;

  // The menu disappears with the focus inside it, so the focus goes back to the button that opened it
  const closeMenu = () => {
    listRef.current.querySelector('[aria-expanded="true"]').focus();
    setOpenId(null);
  };

  return (
    <ul className="trackList" ref={listRef}>
      {tracks.map((track, i) => {
        const isOpen = track.videoId === openId;
        return (
          <li
            key={track.videoId}
            className={
              track.videoId === playingId ? 'track isPlaying' : 'track'
            }
          >
            <button
              type="button"
              className="trackPlay"
              onClick={() => dispatch({ type: 'play', tracks, index: i })}
            >
              <img src={track.thumbnails.medium.url} alt="" loading="lazy" />
              <span className="trackInfo">
                <span className="trackTitle">{track.title}</span>
                <span className="trackDetails">
                  {track.channelTitle} &#8226; {track.videoYear}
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
