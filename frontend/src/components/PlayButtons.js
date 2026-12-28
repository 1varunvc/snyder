// components/PlayButtons.js
import { useQueue } from '../context/QueueContext';
import shuffled from '../shuffled';
import Icon from './Icon';

/**
 * Play a whole list, in its order or in a random one.
 */
export default function PlayButtons({ tracks }) {
  const { dispatch } = useQueue();
  const play = (list) => dispatch({ type: 'play', tracks: list, index: 0 });

  return (
    <>
      <button
        type="button"
        className="button primary"
        onClick={() => play(tracks)}
      >
        <Icon name="play" />
        Play
      </button>
      <button
        type="button"
        className="button"
        onClick={() => play(shuffled(tracks))}
      >
        <Icon name="shuffle" />
        Shuffle
      </button>
    </>
  );
}
