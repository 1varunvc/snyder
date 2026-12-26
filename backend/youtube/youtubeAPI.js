// youtube/youtubeAPI.js
// noinspection ExceptionCaughtLocallyJS

const axios = require('axios');
const config = require('../config/config');
const logger = require('../utils/logger');
const cache = require('../utils/cache');
const AppError = require('../utils/errorHandling/AppError');
const { ERRORS } = require('../utils/errorHandling/errors');

/**
 * Fetches one resource from the YouTube Data API.
 * @param {string} resource - The resource to fetch, such as 'search' or 'videos'.
 * @param {object} params - The query parameters, without the key.
 * @returns {Promise<object>} The response body.
 */
async function fetchYouTubeData(resource, params) {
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

    // YouTube answers 403 or 429 when the daily limit is used up
    const status = error.response && error.response.status;
    throw new AppError(
      status === 403 || status === 429
        ? ERRORS.YOUTUBE_LIMIT_REACHED
        : ERRORS.YOUTUBE_FETCH_FAILED
    );
  }
}

if (config.youtube.enableYouTubeIntegration) {
  const CACHE_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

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

      const results = await fetchYouTubeData('search', {
        q: query,
        part: 'snippet',
        type: 'video',
        videoCategoryId: '10', // Music category
        videoEmbeddable: true,
        maxResults: 30,
      });

      // Cache the data
      await cache.set(cacheKey, results, CACHE_TTL);

      return results;
    } catch (error) {
      logger.error(`Error in searchVideos: ${error}`);
      throw error;
    }
  };

  // The answer is not cached, since the visitor's browser asks for it to replace details that are too old to keep
  exports.getVideos = (videoIds) =>
    fetchYouTubeData('videos', { id: videoIds.join(','), part: 'snippet' });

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
} else {
  // Export functions that return a rejected Promise
  exports.searchVideos = () => {
    logger.warn('YouTube integration is disabled. Cannot perform search.');
    return Promise.reject(new Error('YouTube integration is disabled.'));
  };

  exports.getVideos = () => {
    logger.warn('YouTube integration is disabled. Cannot fetch videos.');
    return Promise.reject(new Error('YouTube integration is disabled.'));
  };

  exports.getVideoDetails = () => {
    logger.warn('YouTube integration is disabled. Cannot fetch video details.');
    return Promise.reject(new Error('YouTube integration is disabled.'));
  };

  exports.getVideoStatistics = () => {
    logger.warn(
      'YouTube integration is disabled. Cannot fetch video statistics.'
    );
    return Promise.reject(new Error('YouTube integration is disabled.'));
  };
}
