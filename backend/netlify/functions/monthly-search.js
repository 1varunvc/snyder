// YouTube may switch off a key that is unused for 90 days. One search a month keeps it in use when nobody visits.
import youtubeAPI from '../../youtube/youtubeAPI.js';
import logger from '../../utils/logger.js';

export default async () => {
  try {
    const { items } = await youtubeAPI.searchVideos('Imagine Dragons');
    logger.info(`The monthly search found ${items.length} videos`);
  } catch (error) {
    logger.error(`The monthly search failed: ${error.message}`);
  }
};

export const config = {
  schedule: '@monthly',
};
