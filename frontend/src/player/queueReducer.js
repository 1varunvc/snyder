// player/queueReducer.js

export const emptyQueue = {
  tracks: [],
  index: 0,
  nextKey: 0,
  skippedTitle: null,
};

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
        skippedTitle: null,
      };
    // Add a track to the end
    case 'add':
      return {
        ...queue,
        tracks: [...tracks, ...withKeys([action.track], nextKey)],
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
    // Move to a track by its position
    case 'goTo':
      return { ...queue, index: action.index, skippedTitle: null };
    // Drop the current track, which cannot be played, so that the next one takes its place
    case 'skip':
      return {
        ...queue,
        tracks: tracks.filter((track, i) => i !== index),
        skippedTitle: tracks[index].title,
      };
    default:
      throw new Error(`Unknown queue action: ${action.type}`);
  }
}
