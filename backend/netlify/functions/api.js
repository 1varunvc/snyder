// Netlify serves the built frontend itself and sends every request under /api to the Express app through this function.
// The extension has to stay ".js". Netlify leaves Express and the other packages out of an ".mjs" function.
import { withLambda } from '@netlify/aws-lambda-compat';
import serverless from 'serverless-http';
import app from '../../server.js';

// Netlify is one proxy in front of the app, so the rate limiter reads the visitor's address from its header
app.set('trust proxy', 1);

export default withLambda(serverless(app));

export const config = {
  path: '/api/*',
  // One visitor cannot use up the 100 daily YouTube searches in a burst
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
