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
    const saved = {
      ...emptyLibrary,
      ...JSON.parse(window.localStorage.getItem(KEY)),
    };
    const known = Object.entries(saved.details);
    const recent = known.filter(([, details]) => ageOf(details) < KEEP_FOR);
    const library = { ...saved, details: Object.fromEntries(recent) };

    // What is too old has to leave the storage as well
    if (recent.length < known.length) saveLibrary(library);
    return library;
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
 * @param {boolean} hasFailed - Whether the details could not be loaded. The ID is enough to play a video, so songs
 * without details are included then, with a number for a name.
 * @returns {object[]} The tracks.
 */
export function tracksOf({ details }, videoIds, hasFailed = false) {
  return videoIds
    .map((videoId, i) => ({
      videoId,
      ...(details[videoId] || {
        title: `Song ${i + 1}`,
        channelTitle: 'Name not available',
        isUnnamed: true,
      }),
      thumbnails: {
        medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
      },
    }))
    .filter(({ isUnnamed }) => !isUnnamed || hasFailed);
}
