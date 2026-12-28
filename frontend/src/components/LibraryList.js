// components/LibraryList.js
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { describeLength, countSongs } from '../formatTime';
import { idsOf, isPlaylist, nameOf } from '../library/libraryReducer';
import { tracksOf } from '../library/libraryStorage';
import { buildPlaylistLink } from '../library/playlistLink';
import useHeldOrder from '../useHeldOrder';
import EmptyList from './EmptyList';
import NameForm from './NameForm';
import PageLink from './PageLink';
import PlayButtons from './PlayButtons';
import StorageNotice from './StorageNotice';
import TrackEditor from './TrackEditor';
import TrackList from './TrackList';
import TrackSkeletons from './TrackSkeletons';
import YouTubeLogo from './YouTubeLogo';

/**
 * One list of the library.
 * @param {string} list - 'favorites', 'recent', or the ID of a playlist.
 */
export default function LibraryList({ list, headingRef, onNavigate }) {
  const { library, change, hasFailed, retry } = useLibrary();
  const [isEditing, setIsEditing] = useState(false);
  const showToast = useToast();

  const recentIds = useHeldOrder(library.recent);
  const videoIds = list === 'recent' ? recentIds : idsOf(library, list);
  const name = nameOf(library, list);

  const back = (
    <PageLink to="/?library" onNavigate={onNavigate} className="backLink">
      Library
    </PageLink>
  );

  if (!videoIds) {
    return (
      <>
        {back}
        <h1 className="pageTitle" ref={headingRef} tabIndex={-1}>
          Playlist Not Found
        </h1>
        <p className="notice">
          This playlist is not saved in this browser. A playlist opens in
          another browser with the link from its &quot;Copy link&quot; button.
        </p>
      </>
    );
  }

  const tracks = tracksOf(library, videoIds, hasFailed);
  const missing = videoIds.filter((id) => !library.details[id]).length;

  const copyLink = async () => {
    const link = buildPlaylistLink(name, videoIds);
    try {
      await navigator.clipboard.writeText(link);
      showToast('Link copied. It opens this list in any browser.');
    } catch {
      window.prompt('Copy this link. It opens this list in any browser.', link);
    }
  };

  const deletePlaylist = () => {
    if (!window.confirm(`Delete the playlist "${name}" from this browser?`)) {
      return;
    }
    change({ type: 'deletePlaylist', list });
    showToast(`"${name}" was deleted`);
    onNavigate('/?library');
  };

  return (
    <>
      <YouTubeLogo />
      {back}
      <h1 className="pageTitle" ref={headingRef} tabIndex={-1}>
        {name}
      </h1>

      {videoIds.length > 0 && (
        <p className="notice">{describeLength(tracks, videoIds.length)}</p>
      )}
      <div className="listActions">
        {tracks.length > 0 && <PlayButtons tracks={tracks} />}
        {videoIds.length > 0 && (
          <button type="button" className="button" onClick={copyLink}>
            Copy link
          </button>
        )}
        {(isPlaylist(list) || videoIds.length > 0) && (
          <button
            type="button"
            className="button"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Done' : 'Edit'}
          </button>
        )}
      </div>
      <StorageNotice />

      {isEditing && isPlaylist(list) && (
        <div className="listActions">
          <NameForm
            label="Name of the playlist"
            button="Rename"
            name={name}
            onSubmit={(newName) =>
              change({ type: 'renamePlaylist', list, name: newName })
            }
          />
          <button
            type="button"
            className="quietButton"
            onClick={deletePlaylist}
          >
            Delete playlist
          </button>
        </div>
      )}

      {!videoIds.length && <EmptyList list={list} />}
      {missing > 0 && !hasFailed && (
        <>
          <p className="visuallyHidden" role="status">
            Loading {countSongs(missing)}
          </p>
          <TrackSkeletons count={Math.min(missing, 6)} />
        </>
      )}
      {missing > 0 && hasFailed && (
        <div className="listActions" role="alert">
          <span className="notice">
            The names of {countSongs(missing)} could not be loaded. They still
            play.
          </span>
          <button type="button" className="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {isEditing ? (
        <TrackEditor
          list={list}
          tracks={tracks}
          isSortable={list !== 'recent'}
          headingRef={headingRef}
        />
      ) : (
        <TrackList tracks={tracks} />
      )}
    </>
  );
}
