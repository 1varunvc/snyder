// storage.js

const PREFIX = 'snyder-';

/** The key of something in the storage, as an event from another tab names it. */
export const keyOf = (name) => PREFIX + name;

/**
 * Read something from the storage of the browser.
 * @param {string} name - What to read, such as 'library'.
 * @returns {*} The saved value, or null if there is none, if it is broken, or if the browser blocks its storage.
 */
export function readSaved(name) {
  try {
    return JSON.parse(window.localStorage.getItem(keyOf(name)));
  } catch {
    return null;
  }
}

/**
 * Save something in the storage of the browser.
 * @param {string} name - What to save, such as 'library'.
 * @param {*} value - The value. Null deletes what was saved.
 * @returns {boolean} Whether it worked. The storage can be full or blocked.
 */
export function writeSaved(name, value) {
  try {
    if (value === null) window.localStorage.removeItem(keyOf(name));
    else window.localStorage.setItem(keyOf(name), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Delete everything that Snyder has saved in this browser.
 */
export const deleteAllSaved = () =>
  ['library', 'queue', 'position', 'player', 'searches'].forEach((name) =>
    writeSaved(name, null)
  );
