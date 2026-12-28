// api/searchApi.js
import { normalizeQuery } from '../searchHistory';

// The error has the status of the answer, or says that there was no answer at all
async function getJson(address) {
  const response = await fetch(address).catch((error) => {
    throw Object.assign(error, { isOffline: true });
  });
  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    throw Object.assign(error, { status: response.status });
  }
  return response.json();
}

// The library needs to know how old the details of a track are
const withDate = (tracks, fetchedAt) =>
  tracks.map((track) => ({ ...track, fetchedAt }));

/**
 * Search for music through the backend.
 * @param {string} query - The search query.
 * @returns {Promise<{songs: object[], videos: object[], fetchedAt: number}>} The search results, and when YouTube sent
 * them. Stored results can be up to 30 days old.
 */
export async function searchMusic(query) {
  const { youtube } = await getJson(
    `/api/search?q=${encodeURIComponent(normalizeQuery(query))}`
  );
  const { tracks, fetchedAt } = youtube;
  return {
    songs: withDate(tracks.audios, fetchedAt),
    videos: withDate(tracks.videos, fetchedAt),
    fetchedAt,
  };
}

/**
 * Get the current details of videos through the backend, which accepts 50 at a time.
 * @param {string[]} videoIds - The IDs of the videos.
 * @returns {Promise<object[]>} The tracks. Videos that no longer exist are missing.
 */
export async function fetchTracks(videoIds) {
  const tracks = new Map();
  for (let i = 0; i < videoIds.length; i += 50) {
    const ids = videoIds.slice(i, i + 50).join(',');
    const answer = await getJson(`/api/tracks?ids=${ids}`);
    withDate(answer.tracks, Date.now()).forEach((track) =>
      // The library asks again for every song whose audience is unknown, so an answer always has to settle it
      tracks.set(track.videoId, {
        ...track,
        isMadeForKids: Boolean(track.isMadeForKids),
      })
    );
  }

  // YouTube does not promise to keep the order
  return videoIds.flatMap((id) => tracks.get(id) || []);
}
