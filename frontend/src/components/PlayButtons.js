// components/PlayButtons.js
import { useQueue } from '../context/QueueContext';
import Icon from './Icon';

// Every order is equally likely
const shuffled = (tracks) => {
  const result = [...tracks];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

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
