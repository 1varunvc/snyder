// config/config.js
const dotenv = require('dotenv');
const path = require('path');
const logger = require('../utils/logger');

// A host does not have to set this. 'npm run start:dev' sets it to 'development'.
const NODE_ENV = process.env.NODE_ENV || 'production';

const envFile =
  NODE_ENV === 'production'
    ? path.resolve(__dirname, '../.env.production')
    : NODE_ENV === 'development'
      ? path.resolve(__dirname, '../.env.development')
      : path.resolve(__dirname, '../.env');

const result = dotenv.config({ path: envFile });

if (result.error) {
  // A host such as Netlify sets the variables itself, so a missing file is not a failure
  logger.info(`No configuration file at ${envFile}. Using the environment.`);
} else {
  logger.info(`Configuration loaded from ${envFile}`);
}

logger.debug(`ENABLE_SPOTIFY_INTEGRATION: ${process.env.ENABLE_SPOTIFY_INTEGRATION}`);
logger.debug(`ENABLE_YOUTUBE_INTEGRATION: ${process.env.ENABLE_YOUTUBE_INTEGRATION}`);
logger.debug(`ENABLE_AUTH_ROUTES: ${process.env.ENABLE_AUTH_ROUTES}`);
logger.debug(`ENABLE_CACHE: ${process.env.ENABLE_CACHE}`);

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: NODE_ENV,
  sessionSecret: process.env.SESSION_SECRET,
  enableAuthRoutes: process.env.ENABLE_AUTH_ROUTES === 'true',
  enableCache: process.env.ENABLE_CACHE === 'true',
  spotify: {
    clientIds: process.env.SPOTIFY_CLIENT_IDS
      ? process.env.SPOTIFY_CLIENT_IDS.split(',')
      : [],
    clientSecrets: process.env.SPOTIFY_CLIENT_SECRETS
      ? process.env.SPOTIFY_CLIENT_SECRETS.split(',')
      : [],
    redirectUri: process.env.SPOTIFY_REDIRECT_URI,
    oauthClientId: process.env.SPOTIFY_OAUTH_CLIENT_ID,
    oauthClientSecret: process.env.SPOTIFY_OAUTH_CLIENT_SECRET,
    enableSpotifyIntegration: process.env.ENABLE_SPOTIFY_INTEGRATION === 'true',
  },
  youtube: {
    apiKeys: process.env.YOUTUBE_API_KEYS
      ? process.env.YOUTUBE_API_KEYS.split(',')
      : [],
    enableYouTubeIntegration: process.env.ENABLE_YOUTUBE_INTEGRATION === 'true',
  },
  redis: {
    url: process.env.REDIS_URL,
  },
  mongoUri: process.env.MONGODB_URI,
};
