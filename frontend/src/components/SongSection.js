// components/SongSection.js
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import TrackList from './TrackList';

/**
 * A heading with its songs. A long list shows the first ones and a button for the others.
 */
export default function SongSection({ heading, tracks, limit }) {
  const [isWhole, setIsWhole] = useState(false);
  const sectionRef = useRef(null);

  // The button takes as much room as a song, so it never stands for a single one
  const isLong = tracks.length > limit + 1;
  const isCut = isLong && !isWhole;

  // The button disappears with the focus on it, so the focus moves to the first new song
  const showAll = () => {
    flushSync(() => setIsWhole(true));
    sectionRef.current
      .querySelectorAll('.trackPlay')
      [limit].focus({ preventScroll: true });
  };

  return (
    <section ref={sectionRef}>
      <h2>{heading}</h2>
      <TrackList tracks={tracks} limit={isCut ? limit : undefined} />
      {isCut && (
        <button type="button" className="quietButton" onClick={showAll}>
          Show {tracks.length - limit} more
          <span className="visuallyHidden"> from {heading}</span>
        </button>
      )}
    </section>
  );
}
