// components/SaveMenu.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';
import NameForm from './NameForm';
import StorageNotice from './StorageNotice';

/**
 * The places where a track can go. It opens inside the list, so it never covers the video.
 */
export default function SaveMenu({ track, onClose }) {
  const { dispatch } = useQueue();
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
    dispatch({ type: 'add', track });
    onClose();
  };

  const createPlaylist = (name) => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks: [track] });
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
      <button type="button" className="pill" onClick={addToQueue}>
        <Icon name="add" />
        Queue
      </button>
      {lists.map(({ id, name, videoIds }) => {
        const isInList = videoIds.includes(track.videoId);
        return (
          <button
            key={id}
            type="button"
            className="pill"
            aria-pressed={isInList}
            onClick={() => change({ type: 'toggle', list: id, track })}
          >
            <Icon name={isInList ? 'check' : 'add'} />
            <span className="pillName">{name}</span>
          </button>
        );
      })}
      <button
        type="button"
        className="pill"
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
