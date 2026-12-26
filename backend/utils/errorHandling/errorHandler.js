// utils/errorHandler.js
const logger = require('../logger');
const AppError = require('./AppError');
const { ERRORS } = require('./errors');

// noinspection JSUnusedLocalSymbols
/**
 * Error handling middleware for Express applications.
 * Logs the error stack (in development mode) and sends a response with the appropriate status code, message, error code, and unique error ID (for 5xx errors).
 *
 * @param {Error} err - The error object caught in the application.
 * @param {Request} req - The request object from Express.
 * @param {Response} res - The response object from Express.
 * @param {function} next - The next middleware function in the pipeline.
 */
module.exports = (err, req, res, next) => {
  // If the error is not an instance of AppError, convert it to AppError
  if (!(err instanceof AppError)) {
    logger.error(`Non-AppError encountered: ${err.message}`);
    err = new AppError(ERRORS.UNKNOWN);
  }

  // Destructure properties from AppError
  const { statusCode, status, message, errorCode, uniqueErrorId } = err;

  // Determine the appropriate user-facing message based on the status code
  let userMessage = '';
  if (statusCode === 500) {
    userMessage = 'An unexpected error occurred.';
  } else {
    userMessage = message; // For other errors, retain the original message
  }

  // Log the error stack only if in development mode
  if (process.env.NODE_ENV === 'development') {
    if (uniqueErrorId) {
      logger.error(
        `Error Code: ${errorCode}\nUnique ID: ${uniqueErrorId}\nStatus: ${status}\nMessage: ${message}\nStack: ${err.stack}`
      );
    } else {
      logger.error(
        `Error Code: ${errorCode}\nStatus: ${status}\nMessage: ${message}\nStack: ${err.stack}`
      );
    }
  } else {
    if (uniqueErrorId) {
      logger.error(
        `Error Code: ${errorCode}\nUnique ID: ${uniqueErrorId}\nStatus: ${status}\nMessage: ${message}`
      );
    } else {
      logger.error(
        `Error Code: ${errorCode}\nStatus: ${status}\nMessage: ${message}`
      );
    }
  }

  // Prepare the response object
  const response = {
    status,
    message: userMessage,
  };

  // Include uniqueErrorId in the response only if it exists (i.e., for 5xx errors)
  if (uniqueErrorId) {
    response.errorId = uniqueErrorId;
  }

  // Send appropriate response status and error message. An error is never stored by a cache.
  res.set('Cache-Control', 'no-store');
  res.status(statusCode).json(response);
};
