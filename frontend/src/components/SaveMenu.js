// components/SaveMenu.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { useToast } from '../context/ToastContext';
import { countSongs } from '../formatTime';
import Icon from './Icon';
import NameForm from './NameForm';
import StorageNotice from './StorageNotice';

/**
 * The places where a track can go. It opens inside the list, so it never covers the video.
 */
export default function SaveMenu({ track, onClose }) {
  const { tracks, index, dispatch } = useQueue();
  const showToast = useToast();
  const { library, change } = useLibrary();
  const [isNaming, setIsNaming] = useState(false);
  const menuRef = useRef(null);
  const namingRef = useRef(null);

  // The menu can open or grow behind the player at the bottom of a phone
  useEffect(() => {
    menuRef.current.scrollIntoView({ block: 'nearest' });
  }, [isNaming]);

  const lists = [
    { id: 'favorites', name: 'Favorites', videoIds: library.favorites },
    ...library.playlists,
  ];

  const addToQueue = () => {
    const picks = tracks.filter((next, i) => i > index && next.isPicked).length;
    // The first song starts right away, which needs no message
    if (tracks.length) {
      showToast(
        picks ? `Plays after ${countSongs(picks)} you added` : 'Plays next'
      );
    }
    dispatch({ type: 'add', track });
    onClose();
  };

  const toggle = (list, name, videoIds) => {
    const position = videoIds.indexOf(track.videoId);
    change({ type: 'toggle', list, track });
    if (position === -1) return;
    showToast(`Removed from "${name}"`, {
      label: 'Undo',
      run: () => change({ type: 'insert', list, track, position }),
    });
  };

  const createPlaylist = (name) => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks: [track] });
    showToast(`"${name}" was created`);
    setIsNaming(false);
    namingRef.current.focus();
  };

  return (
    <div
      className="saveMenu"
      role="group"
      aria-label={`Add ${track.title}`}
      ref={menuRef}
    >
      <button type="button" className="button" onClick={addToQueue}>
        <Icon name="add" />
        Add to queue
      </button>
      {lists.map(({ id, name, videoIds }) => {
        const isInList = videoIds.includes(track.videoId);
        return (
          <button
            key={id}
            type="button"
            className="button"
            aria-pressed={isInList}
            onClick={() => toggle(id, name, videoIds)}
          >
            <Icon name={isInList ? 'check' : 'add'} />
            <span className="buttonName">{name}</span>
          </button>
        );
      })}
      <button
        type="button"
        className="button"
        aria-expanded={isNaming}
        ref={namingRef}
        onClick={() => setIsNaming(!isNaming)}
      >
        New playlist
      </button>
      {isNaming && (
        <NameForm
          label="Name of the playlist"
          button="Create"
          onSubmit={createPlaylist}
        />
      )}
      <StorageNotice />
    </div>
  );
}
