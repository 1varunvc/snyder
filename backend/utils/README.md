# Utilities

This directory contains utility functions and middleware used throughout the application.

- `rateLimiter.js`: Implements rate limiting middleware for routes.
- `errorHandling/`: Lists every error with its status, and turns an error into a response.
- `cache.js` and `redisClient.js`: Keep results in Redis when the cache is switched on.
- `formatter.js` and `regionDetector.js`: Write view counts the way the region of the visitor does.
- `logger.js`: Configures the logging mechanism using Winston.
- `index.js`: Exports utility modules for easy import elsewhere in the application.
