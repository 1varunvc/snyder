// components/Home.js
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import handPicked from '../data/handPicked';
import { tracksOf } from '../library/libraryStorage';
import useHeldOrder from '../useHeldOrder';
import ContinueRow from './ContinueRow';
import ListTiles from './ListTiles';
import RemovedNotice from './RemovedNotice';
import SongCover from './SongCover';
import SongRow from './SongRow';
import YouTubeLogo from './YouTubeLogo';

const RECENT_LIMIT = 6;

/**
 * The home page of a visitor who has saved or played something.
 */
export default function Home({ headingRef, onNavigate }) {
  const { library, hasFailed } = useLibrary();
  const { tracks: queued, index, choose } = useQueue();
  const recentIds = useHeldOrder(library.recent);
  const recent = tracksOf(library, recentIds, hasFailed);
  const playingId = queued[index]?.videoId;

  // Songs that the visitor knows from here are left out. One that starts now stays, so that the row does not move.
  const [others] = useState(() => {
    const known = new Set([
      ...library.recent,
      ...library.favorites,
      ...library.playlists.flatMap(({ videoIds }) => videoIds),
    ]);
    return handPicked.filter(({ videoId }) => !known.has(videoId));
  });

  const lists = ['favorites', ...library.playlists.map(({ id }) => id)];

  return (
    <>
      <h1 className="visuallyHidden" ref={headingRef} tabIndex={-1}>
        Home
      </h1>
      <ContinueRow />
      <RemovedNotice />

      <YouTubeLogo />
      {recent.length > 0 && (
        <section>
          <h2>Recently Played</h2>
          <ul className="covers">
            {recent.slice(0, RECENT_LIMIT).map((track, i) => (
              <li key={track.videoId}>
                <SongCover
                  track={track}
                  isCurrent={track.videoId === playingId}
                  onClick={() => choose(recent, i)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Your Lists</h2>
        <ListTiles lists={lists} onNavigate={onNavigate} />
      </section>
      {others.length > 0 && <SongRow heading="Songs to Try" tracks={others} />}
    </>
  );
}
