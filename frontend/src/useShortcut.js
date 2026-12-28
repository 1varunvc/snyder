// useShortcut.js
import { useEffect, useRef } from 'react';

// These elements use the keys themselves. The current song is left out, so that the space bar pauses it after a click.
// The sliders are left out too, since they use only the arrow keys.
const USES_KEYS = 'a, button:not([aria-current]), input:not([type="range"])';

/**
 * Run an action when a key is pressed anywhere on the page, except inside a control.
 * @param {string} key - The key, as in `event.key`.
 * @param {Function} action - The action.
 */
export default function useShortcut(key, action) {
  const latest = useRef(action);
  latest.current = action;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== key || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.target.closest?.(USES_KEYS)) return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [key]);
}
