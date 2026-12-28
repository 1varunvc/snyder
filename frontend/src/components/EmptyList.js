// components/EmptyList.js
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { tracksOf } from '../library/libraryStorage';
import TrackList from './TrackList';

const SUGGESTION_LIMIT = 6;

const TEXTS = {
  favorites: [
    'No Favorites Yet',
    'Press the heart while a song plays, or the plus button beside any song.',
  ],
  recent: [
    'Nothing Played Yet',
    'A song appears here after it starts to play.',
  ],
  playlist: [
    'This List Is Empty',
    'Press the plus button beside a song, and choose this list.',
  ],
};

/**
 * Says how a list fills up, and offers the songs that were played last to begin with.
 */
export default function EmptyList({ list }) {
  const { library } = useLibrary();
  const [heading, text] = TEXTS[list] || TEXTS.playlist;
  // The order stays while the visitor adds songs from here
  const [suggestions] = useState(() =>
    tracksOf(library, library.recent).slice(0, SUGGESTION_LIMIT)
  );

  return (
    <>
      <h2>{heading}</h2>
      <p className="notice">{text}</p>
      {list !== 'recent' && suggestions.length > 0 && (
        <section>
          <h2>Recently Played</h2>
          <TrackList tracks={suggestions} />
        </section>
      )}
    </>
  );
}
