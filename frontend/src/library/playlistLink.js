// library/playlistLink.js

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

  const videoIds = (params.get('songs') || '')
    .split(',')
    .filter((id) => /^[\w-]{11}$/.test(id));
  // Spreading the name keeps an emoji whole, which `slice` alone can cut in half
  const name = [...params.get('playlist').trim()].slice(0, 60).join('');
  return {
    name: name || 'Shared Playlist',
    videoIds: [...new Set(videoIds)],
  };
}
