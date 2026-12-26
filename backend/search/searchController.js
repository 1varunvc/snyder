// search/searchController.js
const searchService = require('./searchService');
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
    const results = await searchService.unifiedSearch(query);

    // Specifically check if YouTube integration has errors
    if (results.youtube.error) {
      logger.warn('YouTube integration failed during search.');
      // Throw the same AppError that the YouTube service provided
      throw new AppError(results.youtube.errorCode);
    }

    // Netlify keeps each response for a week, so a repeated query uses none of the daily YouTube searches
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    res.set('Netlify-CDN-Cache-Control', 'public, durable, max-age=604800');
    res.set('Netlify-Vary', 'query=q');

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
