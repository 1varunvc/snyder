// components/RemovedNotice.js
import { useLibrary } from '../context/LibraryContext';
import { countSongs } from '../formatTime';

/**
 * Tells the visitor why songs are missing from the favorites and the playlists.
 */
export default function RemovedNotice() {
  const { library, change } = useLibrary();
  const count = library.removedCount;
  if (!count) return null;

  return (
    <div className="banner">
      <p>
        {countSongs(count)} left your lists, because YouTube no longer offers{' '}
        {count === 1 ? 'it' : 'them'}.
      </p>
      <button
        type="button"
        className="quietButton"
        onClick={() => change({ type: 'dismissRemoved' })}
      >
        Dismiss
      </button>
    </div>
  );
}
