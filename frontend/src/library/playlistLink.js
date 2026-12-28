// library/playlistLink.js

/**
 * Take the valid video IDs out of a list that came from outside, each one once.
 * @param {string[]} ids - The list.
 * @returns {string[]} The IDs.
 */
export const readVideoIds = (ids) => [
  ...new Set(ids.filter((id) => /^[\w-]{11}$/.test(id))),
];

/**
 * Shorten the name of a playlist that came from outside to the length that the name field allows.
 * @param {string} name - The name.
 * @returns {string} The name. Spreading it keeps an emoji whole, which `slice` alone can cut in half.
 */
export const readName = (name) =>
  [...name.trim()].slice(0, 60).join('') || 'Shared Playlist';

/**
 * Build a link that holds a whole playlist. The part after '#' never reaches the server that hosts the site.
 * @param {string} name - The name of the playlist.
 * @param {string[]} videoIds - Its videos.
 * @returns {string} The link.
 */
export const buildPlaylistLink = (name, videoIds) =>
  `${window.location.origin}/#playlist=${encodeURIComponent(name)}&songs=${videoIds.join(',')}`;

/**
 * Read a playlist from the part of an address after '#'.
 * @param {string} hash - That part, with the '#'.
 * @returns {{name: string, videoIds: string[]}|null} The playlist, or null if the address holds none.
 */
export function readPlaylistLink(hash) {
  const params = new URLSearchParams(hash.slice(1));
  if (!params.has('playlist')) return null;

  return {
    name: readName(params.get('playlist')),
    videoIds: readVideoIds((params.get('songs') || '').split(',')),
  };
}
