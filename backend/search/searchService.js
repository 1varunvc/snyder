// search/searchService.js
// noinspection ExceptionCaughtLocallyJS

const spotifyAPI = require('../spotify/spotifyAPI');
const youtubeAPI = require('../youtube/youtubeAPI');
const youtubeDataProcessor = require('../youtube/youtubeDataProcessor');
const config = require('../config/config');
const logger = require('../utils/logger');
const cache = require('../utils/cache');
const { ERROR_DEFINITIONS, ERRORS } = require('../utils/errorHandling/errors');

// A search result has no duration, so the videos are requested as well. The results are still useful without it.
async function searchYouTube(query) {
  const apiResults = await youtubeAPI.searchVideos(query);
  const videoIds = (apiResults.items || [])
    .map(({ id }) => id?.videoId)
    .filter(Boolean);

  let apiDetails;
  let hasDetails = true;
  if (videoIds.length) {
    try {
      apiDetails = await youtubeAPI.getVideos(videoIds);
    } catch (error) {
      hasDetails = false;
      logger.warn(`The results have no durations: ${error.message}`);
    }
  }
  const { youtube } = youtubeDataProcessor.processSearchResults(
    apiResults,
    apiDetails
  );
  // The date tells the caches how long they may keep the results, and the visitor how old they are
  return {
    youtube: { ...youtube, fetchedAt: apiResults.fetchedAt },
    hasDetails,
  };
}

/**
 * Service to perform unified search across Spotify and YouTube integrations.
 * @param {string} query - The search query.
 * @returns {{results: object, hasDetails: boolean}} - The search results, and whether the durations could be loaded.
 */
exports.unifiedSearch = async (query) => {
  const cacheKey = `unifiedSearch:${query}`;

  try {
    // Check if data is in cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(
        `Serving unified search results from cache for query: ${query}`
      );
      return { results: cachedData, hasDetails: true };
    }

    logger.debug(`Starting unified search for query: ${query}`);

    const results = {
      spotify: null, // Initialize to null
      youtube: null, // Initialize to null
    };

    let hasDetails = true;

    const searchPromises = [];

    // Check if Spotify integration is enabled
    if (config.spotify.enableSpotifyIntegration) {
      logger.debug('Spotify integration is enabled, adding Spotify search');
      searchPromises.push(
        spotifyAPI
          .search(query)
          .then((data) => {
            results.spotify = data;
          })
          .catch((error) => {
            logger.error(`Error in Spotify search: ${error}`);
            results.spotify = {
              error: ERROR_DEFINITIONS[ERRORS.SPOTIFY_FETCH_FAILED].message,
              errorCode: ERRORS.SPOTIFY_FETCH_FAILED,
            };
          })
      );
    } else {
      logger.info('Spotify integration is disabled, skipping Spotify search');
      results.spotify = {
        error: ERROR_DEFINITIONS[ERRORS.SPOTIFY_DISABLED].message,
        errorCode: ERRORS.SPOTIFY_DISABLED,
      };
    }

    // Check if YouTube integration is enabled
    if (config.youtube.enableYouTubeIntegration) {
      logger.debug('YouTube integration is enabled, adding YouTube search');
      searchPromises.push(
        searchYouTube(query)
          .then((processedResults) => {
            results.youtube = processedResults.youtube;
            hasDetails = processedResults.hasDetails;
          })
          .catch((error) => {
            logger.error(`Error in YouTube search: ${error}`);
            // Instead of setting error fields, throw the AppError from YouTube service
            throw error;
          })
      );
    } else {
      logger.info('YouTube integration is disabled, skipping YouTube search');
      results.youtube = {
        error: ERROR_DEFINITIONS[ERRORS.YOUTUBE_DISABLED].message,
        errorCode: ERRORS.YOUTUBE_DISABLED,
      };
    }

    // Wait for all enabled searches to complete
    await Promise.all(searchPromises);

    logger.debug('Searches completed');

    // Cache the results only if every request worked, so that a failed one is tried again next time
    const hasFailed =
      !hasDetails ||
      results.youtube.error ||
      results.spotify.errorCode === ERRORS.SPOTIFY_FETCH_FAILED;
    if (!hasFailed) {
      await cache.set(
        cacheKey,
        results,
        youtubeAPI.remainingLifetime(results.youtube.fetchedAt)
      );
    }

    return { results, hasDetails };
  } catch (error) {
    logger.error(`Error in unifiedSearch: ${error}`);
    // Re-throw the error to be handled by the controller
    throw error;
  }
};
