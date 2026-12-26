// context/QueueContext.js
import { createContext, useContext, useReducer } from 'react';
import { emptyQueue, queueReducer } from '../player/queueReducer';

const QueueContext = createContext(null);

export function QueueProvider({ children }) {
  const [queue, dispatch] = useReducer(queueReducer, emptyQueue);

  return (
    <QueueContext.Provider value={{ ...queue, dispatch }}>
      {children}
    </QueueContext.Provider>
  );
}

export const useQueue = () => useContext(QueueContext);
