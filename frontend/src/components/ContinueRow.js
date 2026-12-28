// components/ContinueRow.js
import { useState } from 'react';
import { useQueue } from '../context/QueueContext';
import { countSongs, formatTime } from '../formatTime';
import { forgetQueue, loadQueue } from '../player/savedQueue';
import Icon from './Icon';
import SongTitle from './SongTitle';

/**
 * Offers the queue of the last visit. Nothing plays by itself, since browsers block sound before the first press.
 */
export default function ContinueRow() {
  const { tracks, dispatch } = useQueue();
  const [saved, setSaved] = useState(loadQueue);
  if (!saved || tracks.length) return null;

  const track = saved.tracks[saved.index];
  const following = saved.tracks.length - saved.index - 1;

  return (
    <section className="continue" aria-label="Continue">
      <img src={track.thumbnails.medium.url} alt="" />
      <div className="trackInfo">
        <p className="trackTitle">
          <SongTitle track={track} />
        </p>
        <p className="trackDetails">
          {[
            saved.startAt > 0 && `Stopped at ${formatTime(saved.startAt)}`,
            following > 0 && `${countSongs(following)} up next`,
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
      </div>
      <div className="continueActions">
        <button
          type="button"
          className="button primary"
          onClick={() => dispatch({ type: 'resume', ...saved })}
        >
          <Icon name="play" />
          Continue
        </button>
        <button
          type="button"
          className="quietButton"
          onClick={() => {
            forgetQueue();
            setSaved(null);
          }}
        >
          Dismiss
        </button>
      </div>
    </section>
  );
}
