// context/QueueContext.js
import { createContext, useContext, useReducer, useRef, useState } from 'react';
import { emptyQueue, queueReducer } from '../player/queueReducer';

const QueueContext = createContext(null);

export function QueueProvider({ children }) {
  const [queue, dispatch] = useReducer(queueReducer, emptyQueue);
  const [isPlaying, setIsPlaying] = useState(false); // The player reports this
  const playerRef = useRef(null); // The controls of the player, while there is one

  // Pressing the song that is already playing pauses it. Any other song starts and queues the rest of its list.
  const choose = (tracks, index) => {
    if (tracks[index].videoId !== queue.tracks[queue.index]?.videoId) {
      dispatch({ type: 'play', tracks, index });
    } else if (playerRef.current?.isReady) {
      playerRef.current.togglePlay();
    }
  };

  return (
    <QueueContext.Provider
      value={{
        ...queue,
        dispatch,
        choose,
        isPlaying,
        setIsPlaying,
        playerRef,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
}

export const useQueue = () => useContext(QueueContext);
