// components/SongRow.js
import { useRef, useState } from 'react';
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';
import SongCover from './SongCover';

/**
 * Songs side by side. A finger or a trackpad moves the row, and a mouse has two buttons for it. It never moves by itself.
 */
export default function SongRow({ heading, tracks }) {
  const { tracks: queued, index, choose } = useQueue();
  const [edge, setEdge] = useState('start');
  const listRef = useRef(null);
  const playingId = queued[index]?.videoId;

  const handleScroll = () => {
    const { scrollLeft, clientWidth, scrollWidth } = listRef.current;
    // The browser rounds these numbers, so the end can be a pixel away
    const isEnd = scrollLeft + clientWidth >= scrollWidth - 2;
    if (scrollLeft <= 2) setEdge('start');
    else setEdge(isEnd ? 'end' : null);
  };

  const move = (direction) =>
    listRef.current.scrollBy({ left: direction * listRef.current.clientWidth });

  return (
    <section className="songRow">
      <div className="rowHeader">
        <h2>{heading}</h2>
        <div className="rowButtons">
          {/* A button that is really disabled would lose the focus at the end of the row */}
          <button
            type="button"
            className="iconButton"
            aria-label="Earlier songs"
            title="Back"
            aria-disabled={edge === 'start'}
            onClick={() => move(-1)}
          >
            <Icon name="left" />
          </button>
          <button
            type="button"
            className="iconButton"
            aria-label="More songs"
            title="More"
            aria-disabled={edge === 'end'}
            onClick={() => move(1)}
          >
            <Icon name="right" />
          </button>
        </div>
      </div>
      <ul ref={listRef} onScroll={handleScroll}>
        {tracks.map((track, i) => (
          <li key={track.videoId}>
            <SongCover
              track={track}
              isCurrent={track.videoId === playingId}
              hasArtist
              onClick={() => choose(tracks, i)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
