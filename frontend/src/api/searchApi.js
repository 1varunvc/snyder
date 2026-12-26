// api/searchApi.js

async function getJson(address) {
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return response.json();
}

// The library needs to know how old the details of a track are
const withDate = (tracks) => {
  const fetchedAt = Date.now();
  return tracks.map((track) => ({ ...track, fetchedAt }));
};

/**
 * Search for music through the backend.
 * @param {string} query - The search query.
 * @returns {Promise<{songs: object[], videos: object[]}>} The search results.
 */
export async function searchMusic(query) {
  const { youtube } = await getJson(
    `/api/search?q=${encodeURIComponent(query)}`
  );
  const { audios, videos } = youtube.tracks;
  return { songs: withDate(audios), videos: withDate(videos) };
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
    withDate(answer.tracks).forEach((track) =>
      tracks.set(track.videoId, track)
    );
  }

  // YouTube does not promise to keep the order
  return videoIds.flatMap((id) => tracks.get(id) || []);
}
