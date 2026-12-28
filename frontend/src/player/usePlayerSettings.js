// player/usePlayerSettings.js
import { useState } from 'react';
import { readSaved, writeSaved } from '../storage';

export const REPEAT = ['off', 'queue', 'song'];

function loadSettings() {
  const saved = readSaved('player');
  const volume = Number(saved?.volume ?? 100);
  return {
    volume: volume >= 0 && volume <= 100 ? volume : 100,
    isMuted: saved?.isMuted === true,
    repeat: REPEAT.includes(saved?.repeat) ? saved.repeat : 'off',
  };
}

/**
 * The volume and the repeat mode, which stay the same on the next visit.
 * @returns {[object, Function]} The settings, and a function that changes some of them.
 */
export default function usePlayerSettings() {
  const [settings, setSettings] = useState(loadSettings);

  const change = (changes) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    writeSaved('player', next);
  };

  return [settings, change];
}
