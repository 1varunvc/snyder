// components/Results.js
import { useEffect, useState } from 'react';
import { searchMusic } from '../api/searchApi';
import handPicked from '../data/handPicked';
import TrackList from './TrackList';

export default function Results({ query }) {
  const [search, setSearch] = useState({ status: 'loading' });

  useEffect(() => {
    // A slow answer to an earlier query must not replace the current one
    let isCurrent = true;
    setSearch({ status: 'loading' });

    searchMusic(query)
      .then((results) => isCurrent && setSearch({ status: 'done', ...results }))
      .catch(() => isCurrent && setSearch({ status: 'failed' }));

    return () => {
      isCurrent = false;
    };
  }, [query]);

  if (search.status === 'loading') {
    return (
      <p className="notice" role="status">
        Searching for &quot;{query}&quot;
      </p>
    );
  }

  if (search.status === 'failed') {
    return (
      <>
        <p className="notice" role="status">
          Search is resting. Snyder gets 100 new searches a day from YouTube,
          and today&apos;s have most likely run out. They return at midnight
          Pacific Time. Until then, these songs still play.
        </p>
        <TrackList heading="Songs" tracks={handPicked} />
      </>
    );
  }

  if (!search.songs.length && !search.videos.length) {
    return (
      <p className="notice" role="status">
        Nothing found for &quot;{query}&quot;. Try the name of a song or an
        artist.
      </p>
    );
  }

  return (
    <>
      <TrackList heading="Songs" tracks={search.songs} />
      <TrackList heading="Videos" tracks={search.videos} />
    </>
  );
}
