// context/QueueContext.js
import { createContext, useContext, useReducer, useState } from 'react';
import { emptyQueue, queueReducer } from '../player/queueReducer';

const QueueContext = createContext(null);

export function QueueProvider({ children }) {
  const [queue, dispatch] = useReducer(queueReducer, emptyQueue);
  const [isPlaying, setIsPlaying] = useState(false); // The player reports this

  return (
    <QueueContext.Provider
      value={{ ...queue, dispatch, isPlaying, setIsPlaying }}
    >
      {children}
    </QueueContext.Provider>
  );
}

export const useQueue = () => useContext(QueueContext);
