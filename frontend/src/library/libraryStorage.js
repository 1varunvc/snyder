// library/libraryStorage.js
import { emptyLibrary } from './libraryReducer';

const KEY = 'snyder-library';
const DAY = 24 * 60 * 60 * 1000;

// YouTube allows an app to keep the details of a video for 30 days. A search result can be a week old when it is
// saved, so the refresh starts early enough to stay below that.
const REFRESH_AFTER = 20 * DAY;
const KEEP_FOR = 23 * DAY;

const ageOf = ({ fetchedAt }) => Date.now() - fetchedAt;

/**
 * Read the library from the browser, without details that are too old to keep.
 * @returns {object} The library. It is empty if nothing is saved or if the browser blocks its storage.
 */
export function loadLibrary() {
  try {
    const library = {
      ...emptyLibrary,
      ...JSON.parse(window.localStorage.getItem(KEY)),
    };
    return {
      ...library,
      details: Object.fromEntries(
        Object.entries(library.details).filter(
          ([, details]) => ageOf(details) < KEEP_FOR
        )
      ),
    };
  } catch {
    return emptyLibrary;
  }
}

/**
 * Save the library in the browser.
 * @param {object} library - The library.
 * @returns {boolean} Whether it was saved. The storage of a browser can be full or blocked.
 */
export function saveLibrary(library) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(library));
    return true;
  } catch {
    return false;
  }
}

/**
 * Find the videos whose details are missing or need a refresh.
 * @param {object} library - The library.
 * @returns {string[]} Their IDs.
 */
export function findStaleIds({ favorites, recent, playlists, details }) {
  const ids = new Set([
    ...favorites,
    ...recent,
    ...playlists.flatMap(({ videoIds }) => videoIds),
  ]);
  return [...ids].filter(
    (id) => !details[id] || ageOf(details[id]) > REFRESH_AFTER
  );
}

/**
 * Build the tracks of a list for the queue and the page.
 * @param {object} library - The library.
 * @param {string[]} videoIds - The IDs of the list.
 * @returns {object[]} The tracks whose details are known.
 */
export function tracksOf({ details }, videoIds) {
  return videoIds
    .filter((videoId) => details[videoId])
    .map((videoId) => ({
      videoId,
      ...details[videoId],
      thumbnails: {
        medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
      },
    }));
}
