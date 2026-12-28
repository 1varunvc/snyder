// components/SharedPlaylist.js
import { useEffect, useState } from 'react';
import { fetchTracks } from '../api/searchApi';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { countSongs } from '../formatTime';
import { emptyLibrary } from '../library/libraryReducer';
import { tracksOf } from '../library/libraryStorage';
import PlayButtons from './PlayButtons';
import TrackList from './TrackList';
import TrackSkeletons from './TrackSkeletons';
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
  const showToast = useToast();
  const [state, setState] = useState({ status: 'loading', tracks: [] });
  const { status, tracks } = state;
  const ids = videoIds.join(',');

  useEffect(() => {
    let isCurrent = true;
    const asked = ids ? ids.split(',') : [];
    const withoutNames = tracksOf(emptyLibrary, asked, true);
    setState({ status: 'loading', tracks: [] });

    fetchTracks(asked)
      .then((found) => isCurrent && setState({ status: 'done', tracks: found }))
      .catch(
        () => isCurrent && setState({ status: 'failed', tracks: withoutNames })
      );

    return () => {
      isCurrent = false;
    };
  }, [ids, attempt]);

  const save = () => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks });
    showToast('Saved to the library');
    onNavigate(`/?library=${id}`);
  };

  const notices = {
    loading: 'Loading the playlist',
    failed: 'The names of the songs could not be loaded. They still play.',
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
      <p className="notice" role="status">
        {notices[status]}
      </p>
      {status === 'loading' && (
        <TrackSkeletons count={Math.min(videoIds.length, 6)} />
      )}
      {tracks.length > 0 && (
        <div className="listActions">
          <PlayButtons tracks={tracks} />
          <button type="button" className="button" onClick={save}>
            Save to the library
          </button>
        </div>
      )}
      <TrackList tracks={tracks} />
    </>
  );
}
