// components/SharedPlaylist.js
import { useEffect, useState } from 'react';
import { fetchTracks } from '../api/searchApi';
import { useLibrary } from '../context/LibraryContext';
import { countSongs } from './Library';
import TrackList from './TrackList';
import YouTubeLogo from './YouTubeLogo';

/**
 * A playlist that was opened with its link. It is not in the library until the visitor saves it.
 */
export default function SharedPlaylist({
  name,
  videoIds,
  attempt,
  headingRef,
  onNavigate,
}) {
  const { change } = useLibrary();
  const [state, setState] = useState({ status: 'loading', tracks: [] });
  const { status, tracks } = state;
  const ids = videoIds.join(',');

  useEffect(() => {
    let isCurrent = true;
    setState({ status: 'loading', tracks: [] });

    fetchTracks(ids ? ids.split(',') : [])
      .then((found) => isCurrent && setState({ status: 'done', tracks: found }))
      .catch(() => isCurrent && setState({ status: 'failed', tracks: [] }));

    return () => {
      isCurrent = false;
    };
  }, [ids, attempt]);

  const save = () => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks });
    onNavigate(`/?library=${id}`);
  };

  const notices = {
    loading: 'Loading the playlist',
    failed: 'The playlist could not be loaded. Try the link again later.',
    done: tracks.length
      ? `A shared playlist with ${countSongs(tracks.length)}`
      : 'None of the songs in this link can be found.',
  };

  return (
    <>
      <YouTubeLogo />
      <h1 className="pageTitle" ref={headingRef} tabIndex={-1}>
        {name}
      </h1>
      <div className="listActions">
        <span className="notice" role="status">
          {notices[status]}
        </span>
        {tracks.length > 0 && (
          <button type="button" className="pill" onClick={save}>
            Save to the library
          </button>
        )}
      </div>
      <TrackList tracks={tracks} />
    </>
  );
}
