// components/Library.js
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { tracksOf } from '../library/libraryStorage';
import Icon from './Icon';
import NameForm from './NameForm';
import PageLink from './PageLink';
import StorageNotice from './StorageNotice';
import YouTubeLogo from './YouTubeLogo';

export const countSongs = (count) =>
  `${count} ${count === 1 ? 'song' : 'songs'}`;

/**
 * All the lists of the visitor.
 */
export default function Library({ headingRef, onNavigate }) {
  const { library, change } = useLibrary();
  const showToast = useToast();

  const lists = [
    { id: 'favorites', name: 'Favorites', videoIds: library.favorites },
    { id: 'recent', name: 'Recently Played', videoIds: library.recent },
    ...library.playlists,
  ];

  const createPlaylist = (name) => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks: [] });
    showToast(`"${name}" was created`);
  };

  const deleteEverything = () => {
    const isSure = window.confirm(
      'Delete the favorites, the playlists, and the recently played songs from this browser? Nothing changes on YouTube.'
    );
    if (!isSure) return;
    change({ type: 'clear' });
    showToast('Everything was deleted');
  };

  return (
    <>
      <YouTubeLogo />
      <h1 className="pageTitle" ref={headingRef} tabIndex={-1}>
        Library
      </h1>
      <ul className="trackList">
        {lists.map(({ id, name, videoIds }) => {
          const [first] = tracksOf(library, videoIds);
          return (
            <li key={id} className="track">
              <PageLink
                to={`/?library=${id}`}
                onNavigate={onNavigate}
                className="trackPlay"
              >
                {first ? (
                  <img src={first.thumbnails.medium.url} alt="" />
                ) : (
                  <span className="emptyCover">
                    <Icon name={id === 'favorites' ? 'heart' : 'library'} />
                  </span>
                )}
                <span className="trackInfo">
                  <span className="trackTitle">{name}</span>
                  <span className="trackDetails">
                    {countSongs(videoIds.length)}
                  </span>
                </span>
              </PageLink>
            </li>
          );
        })}
      </ul>

      <NameForm
        label="Name of a new playlist"
        button="Create"
        onSubmit={createPlaylist}
      />
      <StorageNotice />
      <p className="notice">
        These lists are saved in this browser only. A browser can clear them
        after some time without a visit, and the link of a playlist brings it
        back.
      </p>
      <button type="button" className="pill" onClick={deleteEverything}>
        Delete everything
      </button>
    </>
  );
}
