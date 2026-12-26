// components/TrackList.js
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';

/**
 * One section of the results. Choosing a track plays it and queues the tracks below it.
 */
export default function TrackList({ heading, tracks }) {
  const { tracks: queued, index, dispatch } = useQueue();
  const playingId = queued[index]?.videoId;

  if (!tracks.length) return null;

  return (
    <section>
      <h2>{heading}</h2>
      <ul className="trackList">
        {tracks.map((track, i) => (
          <li
            key={track.videoId}
            className={
              track.videoId === playingId ? 'track isPlaying' : 'track'
            }
          >
            <button
              type="button"
              className="trackPlay"
              onClick={() => dispatch({ type: 'play', tracks, index: i })}
            >
              <img src={track.thumbnails.medium.url} alt="" loading="lazy" />
              <span className="trackInfo">
                <span className="trackTitle">{track.title}</span>
                <span className="trackDetails">
                  {track.channelTitle} &#8226; {track.videoYear}
                </span>
              </span>
            </button>
            <button
              type="button"
              className="iconButton"
              aria-label={`Add ${track.title} to the queue`}
              title="Add to the queue"
              onClick={() => dispatch({ type: 'add', track })}
            >
              <Icon name="add" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
