// player/savedQueue.js
import { isTooOld } from '../library/libraryStorage';
import { readSaved, writeSaved } from '../storage';

/**
 * Save the queue, so that the next visit can go on with it.
 */
export const saveQueue = (tracks, index) =>
  writeSaved('queue', {
    index,
    // The other details of a track, such as its long description, are not needed again
    tracks: tracks.map(
      ({
        videoId,
        title,
        channelTitle,
        videoYear,
        duration,
        isMadeForKids,
        isPicked,
        isUnnamed,
        fetchedAt,
      }) => ({
        videoId,
        title,
        channelTitle,
        videoYear,
        duration,
        isMadeForKids,
        isPicked,
        isUnnamed,
        fetchedAt,
      })
    ),
  });

// The position changes all the time, so it is saved apart from the queue
export const savePosition = (videoId, seconds) =>
  writeSaved('position', { videoId, seconds });

export function forgetQueue() {
  writeSaved('queue', null);
  writeSaved('position', null);
}

/**
 * Read the queue of the last visit.
 * @returns {{tracks: object[], index: number, startAt: number}|null} The queue, or null if there is nothing to go on
 * with. Songs whose details are too old to keep are left out.
 */
export function loadQueue() {
  const saved = readSaved('queue');
  if (!Array.isArray(saved?.tracks)) return null;

  const current = saved.tracks[saved.index];
  const isKept = (track) =>
    typeof track?.videoId === 'string' &&
    typeof track.title === 'string' &&
    !isTooOld(track);
  if (!isKept(current)) {
    forgetQueue();
    return null;
  }

  const tracks = saved.tracks.filter(isKept);
  const position = readSaved('position');
  return {
    tracks: tracks.map((track) => ({
      ...track,
      thumbnails: {
        medium: {
          url: `https://i.ytimg.com/vi/${track.videoId}/mqdefault.jpg`,
        },
      },
    })),
    index: tracks.indexOf(current),
    startAt:
      position?.videoId === current.videoId
        ? Math.floor(Number(position.seconds)) || 0
        : 0,
  };
}
