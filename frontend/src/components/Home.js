// components/Home.js
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { tracksOf } from '../library/libraryStorage';
import useHeldOrder from '../useHeldOrder';
import ArchiveNotice from './ArchiveNotice';
import ContinueRow from './ContinueRow';
import ListTiles from './ListTiles';
import RemovedNotice from './RemovedNotice';
import SongTitle from './SongTitle';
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
                <button
                  type="button"
                  aria-current={track.videoId === playingId || undefined}
                  onClick={() => choose(recent, i)}
                >
                  <img src={track.thumbnails.medium.url} alt="" />
                  <span className="trackTitle">
                    <SongTitle track={track} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Your Lists</h2>
        <ListTiles lists={lists} onNavigate={onNavigate} />
      </section>
      <ArchiveNotice />
    </>
  );
}
