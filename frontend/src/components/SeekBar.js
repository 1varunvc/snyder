// components/SeekBar.js
import { useEffect, useRef, useState } from 'react';
import { formatTime } from '../formatTime';

/**
 * The position in the song. Dragging moves only the handle, and letting go jumps to the new position once.
 */
export default function SeekBar({ time, playId, isReady, onSeek }) {
  const [draft, setDraft] = useState(null); // The position of the handle while it is dragged
  const inputRef = useRef(null);
  const latestSeek = useRef(onSeek);
  latestSeek.current = onSeek;

  // React reports every step of a drag as a change. The browser's own event comes at the end of the drag.
  useEffect(() => {
    const input = inputRef.current;
    const handleChange = () => {
      latestSeek.current(Number(input.value));
      setDraft(null);
    };
    input.addEventListener('change', handleChange);
    return () => input.removeEventListener('change', handleChange);
  }, []);

  // A new song must not keep the handle where the last one was dragged
  useEffect(() => setDraft(null), [playId]);

  // The browser sends no change event when the handle is let go where the drag began. That event comes after this one,
  // so the reset waits for it.
  const release = () => setTimeout(() => setDraft(null));

  const max = Math.max(1, Math.floor(time.duration));
  const value = Math.min(max, Math.floor(draft ?? time.current));

  return (
    <div className="seek">
      <span>{formatTime(draft ?? time.current)}</span>
      <input
        type="range"
        className="slider"
        aria-label="Position in the song"
        aria-valuetext={`${formatTime(value)} of ${formatTime(time.duration)}`}
        min="0"
        max={max}
        value={value}
        style={{ '--played': `${(value / max) * 100}%` }}
        disabled={!isReady}
        ref={inputRef}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      />
      <span>{formatTime(time.duration)}</span>
    </div>
  );
}
