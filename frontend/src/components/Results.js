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
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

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
  return 'YouTube is not answering searches from Snyder right now. These songs still play.';
};

/**
 * Say when stored results are from. Those of the last hour count as new, since the clock of a visitor can be wrong.
 */
function describeAge(fetchedAt) {
  if (!(Date.now() - fetchedAt > HOUR)) return null;

  const midnight = (time) => new Date(time).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(Date.now()) - midnight(fetchedAt)) / DAY);
  const day = new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
    -days,
    'day'
  );
  return `These are stored results from ${days ? day : 'earlier today'}.`;
}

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

  const { status, error = {}, songs = [], videos = [], fetchedAt } = search;
  const count = songs.length + videos.length;
  const age = count ? describeAge(fetchedAt) : null;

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
      {age && <p className="storedNote">{age}</p>}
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
