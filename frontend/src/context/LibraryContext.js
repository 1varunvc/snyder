// context/LibraryContext.js
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { fetchTracks } from '../api/searchApi';
import { libraryReducer } from '../library/libraryReducer';
import {
  findStaleIds,
  loadLibrary,
  saveLibrary,
} from '../library/libraryStorage';

const LibraryContext = createContext(null);

/**
 * Keeps the favorites, the playlists, and the recently played songs in the browser of the visitor.
 */
export function LibraryProvider({ children }) {
  const [state, setState] = useState(() => ({
    library: loadLibrary(),
    isSaved: true,
  }));
  const [hasFailed, setHasFailed] = useState(false);

  // Two changes can come before the next render, so each one starts from here
  const latest = useRef(state);
  const update = (next) => {
    latest.current = next;
    setState(next);
  };

  const change = useCallback((action) => {
    const library = libraryReducer(latest.current.library, action);
    update({ library, isSaved: saveLibrary(library) });
  }, []);

  // Another tab can change the lists. A phone may not report that to a sleeping tab, so waking up counts as well.
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) setHasFailed(false); // Try again after a time without a connection
      if (!latest.current.isSaved) return;
      update({ library: loadLibrary(), isSaved: true });
    };
    window.addEventListener('storage', reload);
    document.addEventListener('visibilitychange', reload);
    return () => {
      window.removeEventListener('storage', reload);
      document.removeEventListener('visibilitychange', reload);
    };
  }, []);

  // Refresh old details, 50 videos at a time. Each answer changes the library, which starts the next request.
  const nextIds = findStaleIds(state.library).slice(0, 50).join(',');
  useEffect(() => {
    if (!nextIds || hasFailed) return undefined;
    let isCurrent = true;
    const asked = nextIds.split(',');

    fetchTracks(asked)
      .then((tracks) => {
        // So many videos are rarely deleted together. An incomplete answer must not empty the lists.
        if (!tracks.length && asked.length > 5) throw new Error('No videos');
        if (isCurrent) change({ type: 'refresh', asked, tracks });
      })
      .catch(() => isCurrent && setHasFailed(true));

    return () => {
      isCurrent = false;
    };
  }, [nextIds, hasFailed, change]);

  return (
    <LibraryContext.Provider
      value={{ ...state, change, hasFailed, retry: () => setHasFailed(false) }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export const useLibrary = () => useContext(LibraryContext);
