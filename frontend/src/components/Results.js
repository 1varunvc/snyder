// components/Results.js
import { useEffect, useState } from 'react';
import { searchMusic } from '../api/searchApi';
import handPicked from '../data/handPicked';
import TrackList from './TrackList';
import YouTubeLogo from './YouTubeLogo';

/**
 * The results of a query. A new `attempt` searches again, even for the same query.
 */
export default function Results({ query, attempt }) {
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
  }, [query, attempt]);

  const { status, songs = [], videos = [] } = search;
  const count = songs.length + videos.length;

  const sections = [
    { heading: 'Songs', tracks: status === 'failed' ? handPicked : songs },
    { heading: 'Videos', tracks: videos },
  ].filter(({ tracks }) => tracks.length);

  const notices = {
    loading: `Searching for "${query}"`,
    failed:
      "Search is resting. Snyder gets 100 new searches a day from YouTube. If today's have run out, they return at midnight Pacific Time. In the meantime, these songs still play.",
    done: count
      ? `${count} results found`
      : `Nothing found for "${query}". Try the name of a song or an artist.`,
  };

  return (
    <>
      {/* This element stays on the page, so a screen reader announces each change. The lists already show the count. */}
      <p className={count ? 'visuallyHidden' : 'notice'} role="status">
        {notices[status]}
      </p>
      {sections.length > 0 && <YouTubeLogo />}
      {sections.map(({ heading, tracks }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <TrackList tracks={tracks} />
        </section>
      ))}
    </>
  );
}
