// Netlify serves the built frontend itself and sends every request under /api to the Express app through this function.
// The extension has to stay ".js". Netlify leaves Express and the other packages out of an ".mjs" function.
import { withLambda } from '@netlify/aws-lambda-compat';
import serverless from 'serverless-http';
import app from '../../server.js';

const prepareRequest = (req) => {
  // The rate limiter counts by address, and Netlify passes the address of the visitor in this header
  req.ip = req.headers['x-nf-client-connection-ip'];

  // Netlify asks with this header whether its old copy is still correct. Express would answer 304 (not modified),
  // which withLambda cannot send, so the full result is always sent.
  delete req.headers['if-none-match'];
};

export default withLambda(serverless(app, { request: prepareRequest }));

export const config = {
  path: '/api/*',
  // This slows down a visitor who sends many searches at once. YouTube allows 100 a day for everyone together.
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
