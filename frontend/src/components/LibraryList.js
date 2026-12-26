// components/LibraryList.js
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { idsOf } from '../library/libraryReducer';
import { tracksOf } from '../library/libraryStorage';
import { buildPlaylistLink } from '../library/playlistLink';
import { countSongs } from './Library';
import NameForm from './NameForm';
import PageLink from './PageLink';
import PlayButtons from './PlayButtons';
import StorageNotice from './StorageNotice';
import TrackEditor from './TrackEditor';
import TrackList from './TrackList';
import TrackSkeletons from './TrackSkeletons';
import YouTubeLogo from './YouTubeLogo';

const FIXED_NAMES = { favorites: 'Favorites', recent: 'Recently Played' };

/**
 * One list of the library.
 * @param {string} list - 'favorites', 'recent', or the ID of a playlist.
 */
export default function LibraryList({ list, headingRef, onNavigate }) {
  const { library, change, hasFailed, retry } = useLibrary();
  const [isEditing, setIsEditing] = useState(false);
  const showToast = useToast();

  const videoIds = idsOf(library, list);
  const isPlaylist = !FIXED_NAMES[list];
  const name =
    FIXED_NAMES[list] || library.playlists.find(({ id }) => id === list)?.name;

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

      <p className="notice">{countSongs(videoIds.length)}</p>
      <div className="listActions">
        {tracks.length > 0 && <PlayButtons tracks={tracks} />}
        {videoIds.length > 0 && (
          <button type="button" className="pill" onClick={copyLink}>
            Copy link
          </button>
        )}
        {(isPlaylist || videoIds.length > 0) && (
          <button
            type="button"
            className="pill"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Done' : 'Edit'}
          </button>
        )}
      </div>
      <StorageNotice />

      {isEditing && isPlaylist && (
        <div className="listActions">
          <NameForm
            label="Name of the playlist"
            button="Rename"
            name={name}
            onSubmit={(newName) =>
              change({ type: 'renamePlaylist', list, name: newName })
            }
          />
          <button type="button" className="pill" onClick={deletePlaylist}>
            Delete playlist
          </button>
        </div>
      )}

      {!videoIds.length && (
        <p className="notice">
          {list === 'recent'
            ? 'Nothing here yet. A song appears here after it starts to play.'
            : 'Nothing here yet. Add a song with its plus button.'}
        </p>
      )}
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
          <button type="button" className="pill" onClick={retry}>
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
