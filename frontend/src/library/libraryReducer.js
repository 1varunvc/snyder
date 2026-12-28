// library/libraryReducer.js

/**
 * The saved lists. Each list holds video IDs, and `details` holds what is known about each video once.
 * That way a refresh updates a song in every list.
 */
export const emptyLibrary = {
  favorites: [],
  recent: [],
  playlists: [],
  details: {},
  removedCount: 0, // Songs that YouTube no longer offers, until the visitor has seen the message about them
};

const RECENT_LIMIT = 50;

const FIXED_NAMES = { favorites: 'Favorites', recent: 'Recently Played' };

/**
 * @param {object} library - The library.
 * @param {string} list - 'favorites', 'recent', or the ID of a playlist.
 * @returns {string|undefined} The name of the list, or undefined if there is no such playlist.
 */
export const nameOf = (library, list) =>
  FIXED_NAMES[list] || library.playlists.find(({ id }) => id === list)?.name;

/**
 * @param {string} list - 'favorites', 'recent', or the ID of a playlist.
 * @returns {boolean} Whether the visitor made this list, and can rename or delete it.
 */
export const isPlaylist = (list) => !FIXED_NAMES[list];

/**
 * Find the video IDs of a list.
 * @param {object} library - The library.
 * @param {string} list - 'favorites', 'recent', or the ID of a playlist.
 * @returns {string[]|undefined} The IDs, or undefined if there is no such playlist.
 */
export function idsOf(library, list) {
  if (list === 'favorites' || list === 'recent') return library[list];
  return library.playlists.find(({ id }) => id === list)?.videoIds;
}

// Change the video IDs of one list
function withIds(library, list, change) {
  if (list === 'favorites' || list === 'recent') {
    return { ...library, [list]: change(library[list]) };
  }
  return {
    ...library,
    playlists: library.playlists.map((playlist) =>
      playlist.id === list
        ? { ...playlist, videoIds: change(playlist.videoIds) }
        : playlist
    ),
  };
}

const withoutId = (videoId) => (ids) => ids.filter((id) => id !== videoId);

// Remember the details of tracks. A track from the queue can be older than what is already known, or have no name.
function withDetails(library, tracks) {
  const details = { ...library.details };
  tracks.forEach(
    ({
      videoId,
      title,
      channelTitle,
      videoYear,
      duration,
      isMadeForKids,
      isUnnamed,
      fetchedAt = Date.now(),
    }) => {
      if (isUnnamed || details[videoId]?.fetchedAt >= fetchedAt) return;
      details[videoId] = {
        title,
        channelTitle,
        videoYear,
        duration,
        isMadeForKids,
        fetchedAt,
      };
    }
  );
  return { ...library, details };
}

// Forget the details of videos that are no longer in any list
function withoutUnused(library) {
  const { favorites, recent, playlists, details } = library;
  const used = new Set([
    ...favorites,
    ...recent,
    ...playlists.flatMap(({ videoIds }) => videoIds),
  ]);
  return {
    ...library,
    details: Object.fromEntries(
      Object.entries(details).filter(([videoId]) => used.has(videoId))
    ),
  };
}

function change(library, action) {
  switch (action.type) {
    // Add a track to a list, or remove it if it is already there
    case 'toggle': {
      const { videoId } = action.track;
      return withIds(
        withDetails(library, [action.track]),
        action.list,
        (ids) => {
          if (ids.includes(videoId)) return withoutId(videoId)(ids);
          // The newest favorite comes first. A playlist keeps the order in which it was built.
          return action.list === 'favorites'
            ? [videoId, ...ids]
            : [...ids, videoId];
        }
      );
    }
    // Put a track at the top of the recently played ones
    case 'played': {
      const { videoId } = action.track;
      return withIds(withDetails(library, [action.track]), 'recent', (ids) =>
        [videoId, ...withoutId(videoId)(ids)].slice(0, RECENT_LIMIT)
      );
    }
    case 'createPlaylist':
      return {
        ...withDetails(library, action.tracks),
        playlists: [
          ...library.playlists,
          {
            id: action.id,
            name: action.name,
            videoIds: action.tracks.map(({ videoId }) => videoId),
          },
        ],
      };
    case 'renamePlaylist':
      return {
        ...library,
        playlists: library.playlists.map((playlist) =>
          playlist.id === action.list
            ? { ...playlist, name: action.name }
            : playlist
        ),
      };
    case 'deletePlaylist':
      return {
        ...library,
        playlists: library.playlists.filter(({ id }) => id !== action.list),
      };
    case 'remove':
      return withIds(library, action.list, withoutId(action.videoId));
    // Put a removed track back where it was
    case 'insert':
      return withIds(
        withDetails(library, [action.track]),
        action.list,
        (ids) =>
          ids.includes(action.track.videoId)
            ? ids
            : [
                ...ids.slice(0, action.position),
                action.track.videoId,
                ...ids.slice(action.position),
              ]
      );
    // Let two tracks of a list change places
    case 'swap': {
      const [one, other] = action.videoIds;
      return withIds(library, action.list, (ids) =>
        ids.map((id) => (id === one ? other : id === other ? one : id))
      );
    }
    // Store current details. A video that was asked for and is missing no longer exists, so it leaves every list.
    case 'refresh': {
      const found = new Set(action.tracks.map(({ videoId }) => videoId));
      const missing = new Set(action.asked.filter((id) => !found.has(id)));
      const keep = (ids) => ids.filter((id) => !missing.has(id));
      const chosen = new Set([
        ...library.favorites,
        ...library.playlists.flatMap(({ videoIds }) => videoIds),
      ]);
      const lost = [...missing].filter((id) => chosen.has(id));
      return {
        ...withDetails(library, action.tracks),
        favorites: keep(library.favorites),
        recent: keep(library.recent),
        playlists: library.playlists.map((playlist) => ({
          ...playlist,
          videoIds: keep(playlist.videoIds),
        })),
        removedCount: library.removedCount + lost.length,
      };
    }
    case 'dismissRemoved':
      return { ...library, removedCount: 0 };
    // Add the lists of a backup. A playlist with the same name gets the songs that it does not have yet.
    // Two playlists of the file can share a name as well, and those stay apart.
    case 'restore': {
      const merge = (ids, more) => [...new Set([...ids, ...more])];
      const playlists = [...library.playlists];
      const matched = new Set();
      action.backup.playlists.forEach((saved, i) => {
        const position = playlists.findIndex(
          ({ id, name }) => name === saved.name && !matched.has(id)
        );
        if (position === -1) {
          const id = `${action.id}-${i}`;
          playlists.push({ id, ...saved });
          matched.add(id);
          return;
        }
        const { id, videoIds } = playlists[position];
        matched.add(id);
        playlists[position] = {
          ...playlists[position],
          videoIds: merge(videoIds, saved.videoIds),
        };
      });
      return {
        ...library,
        favorites: merge(library.favorites, action.backup.favorites),
        playlists,
      };
    }
    case 'clear':
      return emptyLibrary;
    default:
      throw new Error(`Unknown library action: ${action.type}`);
  }
}

export const libraryReducer = (library, action) =>
  withoutUnused(change(library, action));
