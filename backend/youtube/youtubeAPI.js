// youtube/youtubeAPI.js
// noinspection ExceptionCaughtLocallyJS

const axios = require('axios');
const config = require('../config/config');
const logger = require('../utils/logger');
const cache = require('../utils/cache');
const AppError = require('../utils/errorHandling/AppError');
const { ERRORS } = require('../utils/errorHandling/errors');

const CACHE_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

/**
 * YouTube allows an app to keep its data for 30 days. Results pass through more than one cache, so each of them may
 * only use what is left of that time.
 * @param {number} fetchedAt - When YouTube sent the data, in milliseconds.
 * @returns {number} The seconds that are left.
 */
exports.remainingLifetime = (fetchedAt) =>
  Math.max(0, CACHE_TTL - Math.ceil((Date.now() - fetchedAt) / 1000));

// This runs after a look into the cache, so stored results are served even when the integration is off
function requireIntegration() {
  if (!config.youtube.enableYouTubeIntegration) {
    logger.warn('YouTube integration is disabled. Nothing was fetched.');
    throw new AppError(ERRORS.YOUTUBE_DISABLED);
  }
}

// YouTube also answers 403 for other reasons, such as a key that was switched off
function isLimitReached({ status, data } = {}) {
  const [{ reason } = {}] = data?.error?.errors || [];
  return (
    status === 429 || (status === 403 && /LimitExceeded|quota/.test(reason))
  );
}

/**
 * Fetches one resource from the YouTube Data API.
 * @param {string} resource - The resource to fetch, such as 'search' or 'videos'.
 * @param {object} params - The query parameters, without the key.
 * @returns {Promise<object>} The response body.
 */
async function fetchYouTubeData(resource, params) {
  requireIntegration();
  try {
    const response = await axios.get(
      `https://www.googleapis.com/youtube/v3/${resource}`,
      { params: { key: config.youtube.apiKey, ...params } }
    );
    logger.info(`YouTube API ${resource} request successful`);
    return response.data;
  } catch (error) {
    // The error object holds the API key, so only its message is logged
    logger.error(`Error fetching ${resource} from YouTube: ${error.message}`);

    throw new AppError(
      isLimitReached(error.response)
        ? ERRORS.YOUTUBE_LIMIT_REACHED
        : ERRORS.YOUTUBE_FETCH_FAILED
    );
  }
}

exports.searchVideos = async (query) => {
  const cacheKey = `youtube:search:${query}`;
  try {
    // Check if data is in cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(
        `Serving YouTube search results from cache for query: ${query}`
      );
      return cachedData;
    }

    const answer = await fetchYouTubeData('search', {
      q: query,
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10', // Music category
      videoEmbeddable: true,
      maxResults: 30,
    });
    const results = { ...answer, fetchedAt: Date.now() };

    // Cache the data
    await cache.set(cacheKey, results, CACHE_TTL);

    return results;
  } catch (error) {
    logger.error(`Error in searchVideos: ${error}`);
    throw error;
  }
};

// This does not count as a search. The answer is not cached, since a visitor's browser asks for it to replace details
// that are too old to keep, and the search caches its own.
exports.getVideos = (videoIds) =>
  fetchYouTubeData('videos', {
    id: videoIds.join(','),
    part: 'snippet,contentDetails,status',
  });

exports.getVideoDetails = async (videoId) => {
  const cacheKey = `youtube:videoDetails:${videoId}`;
  try {
    // Check if data is in cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(
        `Serving YouTube video details from cache for video ID: ${videoId}`
      );
      return cachedData;
    }

    const results = await fetchYouTubeData('videos', {
      id: videoId,
      part: 'snippet,contentDetails',
    });

    // Cache the data
    await cache.set(cacheKey, results, CACHE_TTL);

    return results;
  } catch (error) {
    logger.error(`Error in getVideoDetails: ${error}`);
    throw error;
  }
};

exports.getVideoStatistics = async (videoId) => {
  const cacheKey = `youtube:videoStats:${videoId}`;
  try {
    // Check if data is in cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(
        `Serving YouTube video statistics from cache for video ID: ${videoId}`
      );
      return cachedData;
    }

    requireIntegration();
    logger.debug(
      `Fetching video statistics from Return YouTube Dislike API for video ID: ${videoId}`
    );
    const response = await axios.get(
      `https://returnyoutubedislikeapi.com/votes?videoId=${videoId}`
    );

    // Cache the data
    await cache.set(cacheKey, response.data, CACHE_TTL);

    return response.data;
  } catch (error) {
    logger.error(
      `Error fetching data from Return YouTube Dislike API: ${error}`
    );
    throw error;
  }
};
