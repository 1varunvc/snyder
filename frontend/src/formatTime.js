// formatTime.js

const pad = (number) => String(number).padStart(2, '0');

/**
 * @param {number} time - A length or a position, in seconds.
 * @returns {string} The time as '3:07', or as '1:02:03' from an hour on.
 */
export function formatTime(time) {
  const total = Math.floor(time);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = pad(total % 60);
  return hours
    ? `${hours}:${pad(minutes)}:${seconds}`
    : `${minutes}:${seconds}`;
}

/**
 * Describe the size of a list, such as '14 songs, 52 min'.
 * @param {object[]} tracks - The songs whose details are known.
 * @param {number} count - How many songs the list has.
 * @returns {string} The count, with the total time if the length of every song is known.
 */
export function describeLength(tracks, count) {
  const songs = countSongs(count);
  const isKnown =
    tracks.length === count && tracks.every(({ duration }) => duration);
  if (!count || !isKnown) return songs;

  const total = tracks.reduce((sum, { duration }) => sum + duration, 0);
  const minutes = Math.max(1, Math.round(total / 60));
  const hours = Math.floor(minutes / 60);
  return hours
    ? `${songs}, ${hours} h ${minutes % 60} min`
    : `${songs}, ${minutes} min`;
}

export const countSongs = (count) =>
  `${count} ${count === 1 ? 'song' : 'songs'}`;
