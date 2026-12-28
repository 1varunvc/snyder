// components/Results.js
import { useEffect, useState } from 'react';
import { searchMusic } from '../api/searchApi';
import { useLibrary } from '../context/LibraryContext';
import handPicked from '../data/handPicked';
import { findSaved, tracksOf } from '../library/libraryStorage';
import { normalizeQuery, rememberSearch } from '../searchHistory';
import TrackList from './TrackList';
import TrackSkeletons from './TrackSkeletons';
import YouTubeLogo from './YouTubeLogo';

const FALLBACK_LIMIT = 10;

// The backend answers 429 to too many requests at once, and 503 after the 100 searches of a day
const describeFailure = ({ status, isOffline }) => {
  if (isOffline) {
    return 'There is no connection. Search works again when you are back online.';
  }
  if (status === 429) {
    return 'That was a lot of searches in a short time. Try again in a minute.';
  }
  if (status === 503) {
    return "Today's 100 new searches are used up. They return at midnight Pacific Time. In the meantime, these songs still play.";
  }
  return 'Search is not available right now. These songs still play.';
};

/**
 * Songs to offer when search does not work. Without a connection nothing can play.
 */
function findOthers(library, query, { isOffline }) {
  if (isOffline) return [];

  const matches = findSaved(library, query, FALLBACK_LIMIT);
  if (matches.length)
    return [{ heading: 'From Your Library', tracks: matches }];

  const recent = tracksOf(library, library.recent).slice(0, FALLBACK_LIMIT);
  return recent.length
    ? [{ heading: 'Recently Played', tracks: recent }]
    : [{ heading: 'Songs to Try', tracks: handPicked }];
}

/**
 * The results of a query. A new `attempt` searches again if the last one failed.
 * @param {Map} answers - The results of this visit. Going back to a search shows them at once.
 */
export default function Results({ query, attempt, answers, onRetry }) {
  const key = normalizeQuery(query);
  const { library } = useLibrary();
  const [search, setSearch] = useState(() => {
    const answer = answers.get(key);
    return answer ? { status: 'done', ...answer } : { status: 'loading' };
  });

  useEffect(() => {
    if (answers.has(key)) return undefined;

    // A slow answer to an earlier query must not replace the current one
    let isCurrent = true;
    setSearch({ status: 'loading' });

    searchMusic(query)
      .then((results) => {
        answers.set(key, results);
        if (isCurrent) setSearch({ status: 'done', ...results });
      })
      .catch((error) => isCurrent && setSearch({ status: 'failed', error }));

    return () => {
      isCurrent = false;
    };
  }, [query, key, attempt, answers]);

  const { status, error = {}, songs = [], videos = [] } = search;
  const count = songs.length + videos.length;

  useEffect(() => {
    if (count) rememberSearch(query);
  }, [count, query]);

  const sections =
    status === 'failed'
      ? findOthers(library, query, error)
      : [
          { heading: 'Songs', tracks: songs },
          { heading: 'Videos', tracks: videos },
        ].filter(({ tracks }) => tracks.length);

  const notices = {
    loading: `Searching for "${query}"`,
    failed: describeFailure(error),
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
      {status === 'failed' && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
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
