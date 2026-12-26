// player/queueReducer.js

export const emptyQueue = { tracks: [], index: 0, nextKey: 0 };

// The same video can be queued twice, so each entry gets its own key
const withKeys = (tracks, nextKey) =>
  tracks.map((track, i) => ({ ...track, key: nextKey + i }));

/**
 * Update the queue. The track at `index` is playing, and the tracks after it are up next.
 */
export function queueReducer(queue, action) {
  const { tracks, index, nextKey } = queue;

  switch (action.type) {
    // Replace the queue with a list and start at one of its tracks
    case 'play':
      return {
        tracks: withKeys(action.tracks, nextKey),
        index: action.index,
        nextKey: nextKey + action.tracks.length,
      };
    // Add a track to the end. It starts right away if nothing is playing.
    case 'add':
      return {
        tracks: [...tracks, ...withKeys([action.track], nextKey)],
        index,
        nextKey: nextKey + 1,
      };
    // Remove a track that is up next
    case 'remove':
      return {
        ...queue,
        tracks: tracks.filter(
          (track, i) => i <= index || track.key !== action.key
        ),
      };
    // Move to a track by its position. A position outside the queue changes nothing.
    case 'goTo':
      return tracks[action.index] ? { ...queue, index: action.index } : queue;
    default:
      throw new Error(`Unknown queue action: ${action.type}`);
  }
}
