// components/TrackEditor.js
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { idsOf } from '../library/libraryReducer';
import Icon from './Icon';
import SongTitle from './SongTitle';

/**
 * A list of tracks that can be put in order and removed.
 */
export default function TrackEditor({ list, tracks, isSortable, headingRef }) {
  const { library, change } = useLibrary();
  const showToast = useToast();
  const [message, setMessage] = useState('');
  const listRef = useRef(null);

  // The buttons move with their track, so the focus has to follow them
  const move = (i, step) => {
    const videoIds = [tracks[i].videoId, tracks[i + step].videoId];
    const position = i + step + 1;
    flushSync(() => {
      change({ type: 'swap', list, videoIds });
      setMessage(`${tracks[i].title} is now number ${position}`);
    });

    const row = listRef.current.children[i + step];
    const [up, down] = row.querySelectorAll('button');
    const [pressed, other] = step < 0 ? [up, down] : [down, up];
    (pressed.disabled ? other : pressed).focus();
    row.scrollIntoView({ block: 'nearest' }); // A button that kept the focus does not scroll by itself
  };

  const remove = (track, i) => {
    const position = idsOf(library, list).indexOf(track.videoId);
    flushSync(() => change({ type: 'remove', list, videoId: track.videoId }));
    showToast('Song removed', {
      label: 'Undo',
      run: () => change({ type: 'insert', list, track, position }),
    });

    // The next song moves up, so its button is in the same place
    const rows = listRef.current.children;
    const next = rows[Math.min(i, rows.length - 1)];
    (next ? next.lastElementChild : headingRef.current).focus();
  };

  return (
    <>
      <p className="visuallyHidden" role="status">
        {message}
      </p>
      <ol className="trackList" ref={listRef}>
        {tracks.map((track, i) => (
          <li key={track.videoId} className="track">
            <span className="trackInfo">
              <span className="trackTitle">
                <SongTitle track={track} />
              </span>
              <span className="trackDetails">{track.channelTitle}</span>
            </span>
            {isSortable && (
              <>
                <button
                  type="button"
                  className="iconButton"
                  aria-label={`Move ${track.title} up`}
                  title="Move up"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className="iconButton"
                  aria-label={`Move ${track.title} down`}
                  title="Move down"
                  disabled={i === tracks.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <Icon name="down" />
                </button>
              </>
            )}
            <button
              type="button"
              className="iconButton"
              aria-label={`Remove ${track.title}`}
              title="Remove"
              onClick={() => remove(track, i)}
            >
              <Icon name="remove" />
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
