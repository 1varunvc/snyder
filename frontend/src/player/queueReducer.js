// player/queueReducer.js

export const emptyQueue = {
  tracks: [],
  index: 0,
  listId: null, // Changes whenever another list replaces the queue
  isChosen: false, // Whether the visitor chose the current track, and it did not follow by itself
  playId: 0, // Changes whenever a track starts, also when the same one starts again
  nextKey: 0,
  startAt: 0, // Where the current track starts, in seconds. This is not 0 only after an earlier visit is continued.
  skipped: [], // Tracks that could not be played before the current one
};

// The same video can be queued twice, so each entry gets its own key
const withKeys = (tracks, nextKey) =>
  tracks.map((track, i) => ({ ...track, key: nextKey + i }));

/**
 * Update the queue. The track at `index` is playing, and the tracks after it are up next.
 * A track that the visitor added has `isPicked` until it plays. Picked tracks come before the rest of a list.
 */
export function queueReducer(queue, action) {
  const { tracks, index, nextKey } = queue;
  const upNext = tracks.slice(index + 1);
  const fresh = {
    startAt: 0,
    skipped: [],
    isChosen: false,
    playId: queue.playId + 1,
  };

  switch (action.type) {
    // Replace the queue with a list and start at one of its tracks. The picked tracks stay and come next.
    case 'play': {
      const list = withKeys(action.tracks, nextKey);
      const { videoId } = list[action.index];
      const picks = upNext.filter(
        (track) => track.isPicked && track.videoId !== videoId
      );
      const pickedIds = new Set(picks.map((track) => track.videoId));
      return {
        ...fresh,
        tracks: [
          ...list.slice(0, action.index + 1),
          ...picks,
          ...list
            .slice(action.index + 1)
            .filter((track) => !pickedIds.has(track.videoId)),
        ],
        index: action.index,
        isChosen: true,
        listId: nextKey,
        nextKey: nextKey + list.length,
      };
    }
    // Add a track after the ones that were picked earlier. It leaves its old place in the rest of the list.
    case 'add': {
      const [added] = withKeys([action.track], nextKey);
      return {
        ...queue,
        tracks: [
          ...tracks.slice(0, index + 1),
          ...upNext.filter((track) => track.isPicked),
          { ...added, isPicked: true },
          ...upNext.filter(
            (track) => !track.isPicked && track.videoId !== added.videoId
          ),
        ],
        nextKey: nextKey + 1,
      };
    }
    // Remove a track that is up next
    case 'remove':
      return {
        ...queue,
        tracks: tracks.filter(
          (track, i) => i <= index || track.key !== action.key
        ),
      };
    // Remove everything that is up next
    case 'clear':
      return { ...queue, tracks: tracks.slice(0, index + 1) };
    // Bring back what was up next before a removal. Tracks that have played or were added since then are respected.
    // Another list has its own tracks, so the removal no longer matters there.
    case 'restore': {
      if (action.listId !== queue.listId) return queue;
      const played = tracks.slice(0, index + 1);
      const isIn = (list, track) => list.some(({ key }) => key === track.key);
      return {
        ...queue,
        tracks: [
          ...played,
          ...action.upNext.filter((track) => !isIn(played, track)),
          ...upNext.filter((track) => !isIn(action.upNext, track)),
        ],
      };
    }
    // Move to a track by its position. A picked track that is reached or passed is an ordinary one from then on.
    case 'goTo':
      return {
        ...queue,
        ...fresh,
        tracks: tracks.map((track, i) =>
          i <= action.index && track.isPicked
            ? { ...track, isPicked: false }
            : track
        ),
        index: action.index,
      };
    // Drop the current track, which cannot be played, so that the next one takes its place. After the last one, the
    // queue starts again.
    case 'skip': {
      const { title } = tracks[index];
      const kept = tracks.filter((track, i) => i !== index);
      return {
        ...queue,
        ...fresh,
        tracks: kept,
        index: index < kept.length ? index : 0,
        skipped: [...queue.skipped, { title, code: action.code }],
      };
    }
    // Go on with the queue of an earlier visit
    case 'resume':
      return {
        ...fresh,
        tracks: withKeys(action.tracks, nextKey),
        index: action.index,
        startAt: action.startAt,
        isChosen: true,
        listId: nextKey,
        nextKey: nextKey + action.tracks.length,
      };
    case 'stop':
      return { ...emptyQueue, nextKey };
    default:
      throw new Error(`Unknown queue action: ${action.type}`);
  }
}
