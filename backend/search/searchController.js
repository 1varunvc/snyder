// search/searchController.js
const searchService = require('./searchService');
const youtubeAPI = require('../youtube/youtubeAPI');
const youtubeDataProcessor = require('../youtube/youtubeDataProcessor');
const config = require('../config/config');
const logger = require('../utils/logger');
const AppError = require('../utils/errorHandling/AppError');
const { ERRORS } = require('../utils/errorHandling/errors');

/**
 * Controller to handle search requests.
 */
exports.search = async (req, res, next) => {
  // An address such as '/api/search?q[]=song' holds a list or an object, which is treated as no query
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!query) {
    logger.warn('Missing required parameter: q in search');
    // Use AppError with predefined error code
    return next(new AppError(ERRORS.MISSING_QUERY));
  }

  try {
    logger.debug(`Performing unified search for query: ${query}`);
    const { results, hasDetails } = await searchService.unifiedSearch(query);

    // Specifically check if YouTube integration has errors
    if (results.youtube.error) {
      logger.warn('YouTube integration failed during search.');
      // Throw the same AppError that the YouTube service provided
      throw new AppError(results.youtube.errorCode);
    }

    if (results.spotify.errorCode === ERRORS.SPOTIFY_FETCH_FAILED) {
      // Half of the results are missing, so the next request has to try again
      res.set('Cache-Control', 'no-store');
    } else {
      // Netlify keeps each response until YouTube's data is 30 days old, so a repeated query uses none of the daily
      // YouTube searches. Results without durations are kept for five minutes, since asking again at once would use up
      // those searches.
      const lifetime = hasDetails
        ? youtubeAPI.remainingLifetime(results.youtube.fetchedAt)
        : 300;
      res.set('Cache-Control', 'public, max-age=0, must-revalidate');
      res.set(
        'Netlify-CDN-Cache-Control',
        `public, durable, max-age=${lifetime}`
      );
      res.set('Netlify-Vary', 'query=q');
    }

    // If YouTube search was successful, send the results
    res.status(200).json(results);
    logger.info('Unified search completed successfully.');
  } catch (error) {
    logger.error(`Error in searchController.search: ${error}`);
    // If the error is already an instance of AppError, pass it directly
    if (error instanceof AppError) {
      return next(error);
    }
    // For unexpected errors, wrap them in AppError with a generic unknown error code
    next(new AppError(ERRORS.UNKNOWN));
  }
};

/**
 * Controller to return the current details of videos that a visitor has saved.
 * YouTube accepts up to 50 videos at once, and this does not count as a search.
 */
exports.getTracks = async (req, res, next) => {
  const videoIds =
    typeof req.query.ids === 'string' ? req.query.ids.split(',') : [];

  if (
    !videoIds.length ||
    videoIds.length > 50 ||
    !videoIds.every((id) => /^[\w-]{11}$/.test(id))
  ) {
    return next(new AppError(ERRORS.YOUTUBE_INVALID_VIDEOIDS));
  }
  if (!config.youtube.enableYouTubeIntegration) {
    return next(new AppError(ERRORS.YOUTUBE_DISABLED));
  }

  try {
    const apiResults = await youtubeAPI.getVideos(videoIds);
    res.set('Cache-Control', 'no-store');
    res
      .status(200)
      .json({ tracks: youtubeDataProcessor.processVideos(apiResults) });
  } catch (error) {
    logger.error(`Error in searchController.getTracks: ${error}`);
    next(error);
  }
};
