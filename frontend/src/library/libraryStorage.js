// library/libraryStorage.js
import { normalizeQuery } from '../searchHistory';
import { readSaved, writeSaved } from '../storage';
import { emptyLibrary } from './libraryReducer';

const NAME = 'library';
const DAY = 24 * 60 * 60 * 1000;

// YouTube allows an app to keep the details of a video for 30 days. A search result can be a week old when it is
// saved, so the refresh starts early enough to stay below that.
const REFRESH_AFTER = 20 * DAY;
const KEEP_FOR = 23 * DAY;

const ageOf = ({ fetchedAt }) => Date.now() - fetchedAt;

/**
 * @param {object} details - The details of a video. A song without a name has no date, so it never gets too old.
 * @returns {boolean} Whether they are too old to keep.
 */
export const isTooOld = (details) => ageOf(details) >= KEEP_FOR;

const readIds = (value) =>
  Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];

/**
 * Read the library from the browser, without details that are too old to keep. What does not have the expected shape
 * is left out, since one broken value would otherwise stop the app on every visit.
 * @returns {object} The library. It is empty if nothing is saved or if the browser blocks its storage.
 */
export function loadLibrary() {
  const saved = readSaved(NAME);
  if (!saved) return emptyLibrary;

  const playlists = Array.isArray(saved.playlists) ? saved.playlists : [];
  const known = Object.entries(saved.details || {});
  const recent = known.filter(
    ([, details]) =>
      typeof details?.title === 'string' &&
      Number.isFinite(details.fetchedAt) &&
      !isTooOld(details)
  );
  const library = {
    favorites: readIds(saved.favorites),
    recent: readIds(saved.recent),
    playlists: playlists
      .filter((list) => list?.id && typeof list.name === 'string')
      .map((list) => ({ ...list, videoIds: readIds(list.videoIds) })),
    details: Object.fromEntries(recent),
    removedCount: Number(saved.removedCount) || 0,
  };

  // What is too old has to leave the storage as well
  if (recent.length < known.length) saveLibrary(library);
  return library;
}

/**
 * Save the library in the browser.
 * @param {object} library - The library.
 * @returns {boolean} Whether it was saved. The storage of a browser can be full or blocked.
 */
export const saveLibrary = (library) => writeSaved(NAME, library);

/**
 * Find the videos whose details are missing or need a refresh. Songs from before Snyder looked up the audience count too.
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
    (id) =>
      !details[id] ||
      ageOf(details[id]) > REFRESH_AFTER ||
      details[id].isMadeForKids === undefined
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

/**
 * Find saved songs by the words in their title or the name of their channel.
 * @param {object} library - The library.
 * @param {string} text - The words. All of them have to match.
 * @param {number} limit - How many songs to return at most.
 * @returns {object[]} The tracks.
 */
export function findSaved(library, text, limit) {
  const words = normalizeQuery(text).split(' ').filter(Boolean);
  const ids = new Set([
    ...library.favorites,
    ...library.playlists.flatMap(({ videoIds }) => videoIds),
    ...library.recent,
  ]);
  return tracksOf(library, [...ids])
    .filter(({ title, channelTitle }) => {
      const name = normalizeQuery(`${title} ${channelTitle}`);
      return words.every((word) => name.includes(word));
    })
    .slice(0, limit);
}
