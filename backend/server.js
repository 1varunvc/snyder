// server.js
const express = require('express');
const config = require('./config/config');
const { authRoutes } = require('./auth');
const { spotifyRoutes } = require('./spotify');
const { youtubeRoutes } = require('./youtube');
const { searchRoutes } = require('./search');
const { testRoutes } = require('./test');
const { globalLimiter, errorHandler, logger } = require('./utils');
const redisClient = require('./utils/redisClient'); // Import the Redis client
const AppError = require('./utils/errorHandling/AppError'); // Import AppError
const { ERRORS } = require('./utils/errorHandling/errors');

const app = express();

// Handle uncaught exceptions before the server starts
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  logger.error(err.stack);
  process.exit(1); // Exit the process immediately
});

logger.info('Starting the Express server');

// Apply global rate limiter
app.use(globalLimiter);

// Use sessions and authentication routes if enabled. They need Spotify credentials and a session secret.
if (config.enableAuthRoutes) {
  const session = require('express-session');
  const passport = require('passport');
  require('./auth/authService'); // Initialize passport strategies

  // Configure Express session
  app.use(
    session({
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: config.nodeEnv === 'production', // Set to true in production
        httpOnly: true, // Helps prevent XSS
        maxAge: 24 * 60 * 60 * 1000, // 1 day
      },
    })
  );

  logger.debug('Express session configured');

  // Initialize Passport
  app.use(passport.initialize());
  app.use(passport.session());

  logger.debug('Passport initialized');

  logger.info('Authentication routes are enabled');
  app.use('/auth', authRoutes);
} else {
  logger.info('Authentication routes are disabled');
}

// Conditionally mount Spotify and YouTube routes only in development
if (config.nodeEnv === 'development') {
  if (config.spotify.enableSpotifyIntegration) {
    logger.info('Spotify integration is enabled in development');
    app.use('/api/spotify', spotifyRoutes);
  }

  if (config.youtube.enableYouTubeIntegration) {
    logger.info('YouTube integration is enabled in development');
    app.use('/api/youtube', youtubeRoutes);
  }
}

// Use search routes
logger.info('Setting up search routes');
app.use('/api', searchRoutes);

// Mount testRoutes only in development
if (config.nodeEnv === 'development') {
  logger.info(`Node environment is 'development', mounting test routes.`);
  app.use('/', testRoutes);
} else {
  logger.info('Test routes are not enabled');
}

// Default route
app.get('/', (req, res) => {
  logger.debug('Received request on default route');
  res.status(200).send('Welcome to the Snyder API.');
});

// Handle undefined routes
app.all('*', (req, res, next) => {
  logger.warn(`Undefined route accessed: ${req.originalUrl}`);
  next(new AppError(ERRORS.ROUTE_NOT_FOUND));
});

// Error handling middleware
app.use(errorHandler);

/**
 * Function to start the server after Redis connection (if enabled)
 */
const startServer = async () => {
  if (config.enableCache) {
    try {
      // Ensure the Redis client is connected
      if (!redisClient.isOpen) {
        logger.info('Connecting to Redis...');
        await redisClient.connect();
      }
      logger.info('Redis client connected. Starting server...');
    } catch (error) {
      logger.error(`Failed to connect to Redis. Server not started. ${error}`);
      process.exit(1); // Exit the application if Redis connection fails
    }
  } else {
    logger.info(
      'Caching is disabled. Starting server without Redis connection...'
    );
  }

  const server = app.listen(config.port, () => {
    logger.info(`Server is running on http://localhost:${config.port}`);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    logger.error(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
    // Close server & exit process
    server.close(() => {
      process.exit(1);
    });
  });
};

// Netlify imports the app and runs it as a function, so the server starts only when this file is run directly
if (require.main === module) {
  startServer();
}

// Graceful shutdown handler
process.on('SIGINT', async () => {
  logger.info('Received SIGINT. Shutting down gracefully...');

  if (config.enableCache && redisClient) {
    try {
      await redisClient.disconnect();
      logger.info('Redis client disconnected');
    } catch (error) {
      logger.error(`Error disconnecting Redis client: ${error}`);
    }
  }

  logger.info('Shutting down the server...');
  process.exit();
});

module.exports = app;
