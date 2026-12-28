// library/backup.js
import { readName, readVideoIds } from './playlistLink';

/**
 * Build a file with the favorites and the playlists. It holds no titles, since YouTube does not allow an app to keep
 * them for longer than 30 days. Restoring the file asks for the current ones.
 * @param {object} library - The library.
 * @returns {string} The contents of the file.
 */
export const buildBackup = ({ favorites, playlists }) =>
  JSON.stringify(
    {
      app: 'Snyder',
      favorites,
      playlists: playlists.map(({ name, videoIds }) => ({ name, videoIds })),
    },
    null,
    2
  );

const readList = (value) => readVideoIds(Array.isArray(value) ? value : []);

/**
 * Read a backup. The file can come from anywhere, so only what is valid is taken from it.
 * @param {string} text - The contents of the file.
 * @returns {{favorites: string[], playlists: object[]}|null} The lists, or null if the file is not a backup.
 */
export function readBackup(text) {
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    return null;
  }
  if (saved?.app !== 'Snyder') return null;

  const playlists = Array.isArray(saved.playlists) ? saved.playlists : [];
  return {
    favorites: readList(saved.favorites),
    playlists: playlists
      .filter((list) => typeof list?.name === 'string')
      .map(({ name, videoIds }) => ({
        name: readName(name),
        videoIds: readList(videoIds),
      })),
  };
}
