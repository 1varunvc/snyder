// components/OtherSongs.js
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import handPicked from '../data/handPicked';
import { idsOf, nameOf } from '../library/libraryReducer';
import { findSaved, tracksOf } from '../library/libraryStorage';
import { loadSearches, normalizeQuery } from '../searchHistory';
import Icon from './Icon';
import PageLink from './PageLink';
import SongSection from './SongSection';
import YouTubeLogo from './YouTubeLogo';

const VISIBLE = 5;

/**
 * Sort everything that can still play into lists. A song that is in more than one of them stays in the first.
 */
function groupSongs(library, query) {
  const lists = ['recent', 'favorites', ...library.playlists.map((p) => p.id)];
  const groups = [
    {
      key: 'matches',
      heading: 'From Your Library',
      videoIds: findSaved(library, query).map(({ videoId }) => videoId),
    },
    ...lists.map((list) => ({
      key: list,
      heading: nameOf(library, list),
      videoIds: idsOf(library, list),
    })),
  ];

  const seen = new Set();
  const isNew = (videoId) => !seen.has(videoId) && seen.add(videoId);
  return {
    groups: groups.map((group) => ({
      ...group,
      videoIds: group.videoIds.filter(isNew),
    })),
    others: handPicked.filter(({ videoId }) => isNew(videoId)),
  };
}

/**
 * What to play when search does not work: the last searches, the songs of the visitor, and songs that Snyder suggests.
 */
export default function OtherSongs({ query, onNavigate }) {
  const { library, hasFailed } = useLibrary();

  // Playing or saving a song changes the library. The lists stay as they were, so that no song moves away.
  const [start] = useState(library);
  const [{ groups, others }] = useState(() => groupSongs(library, query));
  const [searches] = useState(() =>
    loadSearches().filter(
      (words) => normalizeQuery(words) !== normalizeQuery(query)
    )
  );

  const details = { ...start.details, ...library.details };
  const sections = [
    ...groups.map(({ videoIds, ...group }) => ({
      ...group,
      tracks: tracksOf({ details }, videoIds, hasFailed),
    })),
    { key: 'others', heading: 'Songs to Try', tracks: others },
  ].filter(({ tracks }) => tracks.length);

  return (
    <>
      {searches.length > 0 && (
        <section>
          <h2>Recent Searches</h2>
          <p className="storedNote">
            These work if their results are still stored.
          </p>
          <ul className="searches">
            {searches.map((words) => (
              <li key={words}>
                <PageLink
                  to={`/?q=${encodeURIComponent(words)}`}
                  onNavigate={onNavigate}
                  className="button"
                >
                  <Icon name="history" />
                  <span className="buttonName">{words}</span>
                </PageLink>
              </li>
            ))}
          </ul>
        </section>
      )}
      <YouTubeLogo />
      {sections.map(({ key, heading, tracks }) => (
        <SongSection
          key={key}
          heading={heading}
          tracks={tracks}
          limit={VISIBLE}
        />
      ))}
    </>
  );
}
