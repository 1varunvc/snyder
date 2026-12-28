// components/UpNext.js
import { useRef } from 'react';
import { useQueue } from '../context/QueueContext';
import { useToast } from '../context/ToastContext';
import Icon from './Icon';
import SongTitle from './SongTitle';

/**
 * The songs that follow the current one.
 */
export default function UpNext({ isOpen }) {
  const { tracks, index, listId, dispatch } = useQueue();
  const showToast = useToast();
  const headingRef = useRef(null);
  const upNext = tracks.slice(index + 1);

  // The button that was pressed disappears with its song, so the focus moves to the heading above it
  const change = (action, message) => {
    dispatch(action);
    headingRef.current.focus();
    showToast(message, {
      label: 'Undo',
      run: () => dispatch({ type: 'restore', listId, upNext }),
    });
  };

  return (
    <section className={isOpen ? 'queue isOpen' : 'queue'}>
      <div className="queueHeader">
        <h2 ref={headingRef} tabIndex={-1}>
          Up Next
        </h2>
        {upNext.length > 0 && (
          <button
            type="button"
            className="quietButton"
            onClick={() => change({ type: 'clear' }, 'Queue cleared')}
          >
            Clear
          </button>
        )}
      </div>
      {upNext.length ? (
        <ol>
          {upNext.map((track, i) => (
            <li key={track.key} className="track">
              <button
                type="button"
                className="trackPlay"
                onClick={() => dispatch({ type: 'goTo', index: index + 1 + i })}
              >
                <span className="trackInfo">
                  <span className="trackTitle">
                    <SongTitle track={track} />
                  </span>
                  <span className="trackDetails">
                    {[track.isPicked && 'Added by you', track.channelTitle]
                      .filter(Boolean)
                      .join(' \u2022 ')}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="iconButton"
                aria-label={`Remove ${track.title} from the queue`}
                title="Remove from the queue"
                onClick={() =>
                  change(
                    { type: 'remove', key: track.key },
                    'Removed from the queue'
                  )
                }
              >
                <Icon name="remove" />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="notice">Nothing yet. Add a song with its plus button.</p>
      )}
    </section>
  );
}
