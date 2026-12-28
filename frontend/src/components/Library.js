// components/Library.js
import { useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { useToast } from '../context/ToastContext';
import { buildBackup, readBackup } from '../library/backup';
import { deleteAllSaved } from '../storage';
import ListTiles from './ListTiles';
import NameForm from './NameForm';
import RemovedNotice from './RemovedNotice';
import StorageNotice from './StorageNotice';
import YouTubeLogo from './YouTubeLogo';

/**
 * All the lists of the visitor.
 */
export default function Library({ headingRef, onNavigate }) {
  const { library, change, retry } = useLibrary();
  const { dispatch } = useQueue();
  const showToast = useToast();
  const [isNaming, setIsNaming] = useState(false);
  const namingRef = useRef(null);
  const fileRef = useRef(null);

  const createPlaylist = (name) => {
    const id = Date.now().toString(36);
    change({ type: 'createPlaylist', id, name, tracks: [] });
    showToast(`"${name}" was created`);
    setIsNaming(false);
    namingRef.current.focus();
  };

  const saveBackup = () => {
    const file = new Blob([buildBackup(library)], { type: 'application/json' });
    const address = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = address;
    link.download = 'snyder-library.json';
    link.click();
    // The browser needs the address until it has started to save the file
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  };

  const restoreBackup = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // The same file can be chosen again
    if (!file) return;

    const backup = readBackup(await file.text().catch(() => ''));
    if (!backup) {
      showToast('This file is not a backup of Snyder');
      return;
    }
    change({ type: 'restore', id: Date.now().toString(36), backup });
    retry(); // The names of the songs are not in the file
    showToast('The backup was added to your library');
  };

  const deleteEverything = () => {
    const isSure = window.confirm(
      'Delete the favorites, the playlists, the recently played songs, the queue, and the recent searches from this browser? The music stops. Nothing changes on YouTube.'
    );
    if (!isSure) return;
    dispatch({ type: 'stop' });
    change({ type: 'clear' });
    deleteAllSaved();
    showToast('Everything was deleted');
  };

  return (
    <>
      <YouTubeLogo />
      <div className="pageHeader">
        <h1 className="pageTitle" ref={headingRef} tabIndex={-1}>
          Library
        </h1>
        <button
          type="button"
          className="button"
          aria-expanded={isNaming}
          ref={namingRef}
          onClick={() => setIsNaming(!isNaming)}
        >
          New playlist
        </button>
      </div>
      {isNaming && (
        <NameForm
          label="Name of a new playlist"
          button="Create"
          onSubmit={createPlaylist}
        />
      )}
      <RemovedNotice />
      <StorageNotice />

      <ListTiles lists={['favorites', 'recent']} onNavigate={onNavigate} />
      {library.playlists.length > 0 && (
        <section>
          <h2>Playlists</h2>
          <ListTiles
            lists={library.playlists.map(({ id }) => id)}
            onNavigate={onNavigate}
          />
        </section>
      )}

      <section className="storage">
        <h2>Backup</h2>
        <p className="notice">
          Your lists live only in this browser, which can clear them after some
          time without a visit. A backup file keeps the favorites and the
          playlists.
        </p>
        <div className="listActions">
          <button type="button" className="button" onClick={saveBackup}>
            Save a backup
          </button>
          <button
            type="button"
            className="button"
            onClick={() => fileRef.current.click()}
          >
            Restore a backup
          </button>
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Backup file"
            hidden
            ref={fileRef}
            onChange={restoreBackup}
          />
        </div>
        <button
          type="button"
          className="quietButton"
          onClick={deleteEverything}
        >
          Delete everything
        </button>
      </section>
    </>
  );
}
