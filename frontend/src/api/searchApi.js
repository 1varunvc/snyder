// api/searchApi.js

/**
 * Search for music through the backend.
 * @param {string} query - The search query.
 * @returns {Promise<{songs: object[], videos: object[]}>} The search results.
 */
export async function searchMusic(query) {
  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error(`Search failed with status ${response.status}`);
  }

  const { audios, videos } = (await response.json()).youtube.tracks;
  return { songs: audios, videos };
}
