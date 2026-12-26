// components/Results.js
import { useEffect, useState } from 'react';
import { searchMusic } from '../api/searchApi';
import handPicked from '../data/handPicked';
import TrackList from './TrackList';
import TrackSkeletons from './TrackSkeletons';
import YouTubeLogo from './YouTubeLogo';

/**
 * The results of a query. A new `attempt` searches again if the last one failed.
 * @param {Map} answers - The results of this visit. Going back to a search shows them at once.
 */
export default function Results({ query, attempt, answers }) {
  const [search, setSearch] = useState(() => {
    const answer = answers.get(query);
    return answer ? { status: 'done', ...answer } : { status: 'loading' };
  });

  useEffect(() => {
    if (answers.has(query)) return undefined;

    // A slow answer to an earlier query must not replace the current one
    let isCurrent = true;
    setSearch({ status: 'loading' });

    searchMusic(query)
      .then((results) => {
        answers.set(query, results);
        if (isCurrent) setSearch({ status: 'done', ...results });
      })
      .catch(() => isCurrent && setSearch({ status: 'failed' }));

    return () => {
      isCurrent = false;
    };
  }, [query, attempt, answers]);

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
      <p
        className={count || status === 'loading' ? 'visuallyHidden' : 'notice'}
        role="status"
      >
        {notices[status]}
      </p>
      {status === 'loading' && <TrackSkeletons />}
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
