// youtube/youtubeDataProcessor.js
const he = require('he');
const productionHouses = require('../config/productionHouses');
const logger = require('../utils/logger');
const { formatCount } = require('../utils/formatter');

// TODO: Fix these typedefs; they are not properly organised below.
/**
 * @typedef {Object} NativeMetadata
 * @property {string} title
 * @property {string} description
 * @property {string} channelId
 * @property {string} channelTitle
 * @property {Object} thumbnails
 * @property {string} [publishedAt] - ISO Date string, can be optional
 */

/**
 * @typedef {Object} ThirdPartyMetadata
 * @property {string} id
 * @property {NativeMetadata} snippet
 * @property {Object} contentDetails
 */

/**
 * Normalize text by converting to lowercase and removing special characters.
 * @param {string} text - The text to normalize.
 * @returns {string} The normalized text.
 */
function normalizeText(text) {
  return text.toLowerCase().replace(/[^\w\s]/gi, '');
}

/**
 * Normalize a channel name, so that 'Sony Music India', 'SonyMusicIndiaVEVO', and 'Sony Music India - Topic' are all the same.
 * @param {string} channelTitle - The channel name to normalize.
 * @returns {string} The normalized channel name.
 */
function normalizeChannelTitle(channelTitle) {
  return normalizeText(channelTitle.replace(/ - topic$/i, ''))
    .replace(/vevo|music/g, '')
    .replace(/\s+/g, '');
}

const normalizedProductionHouses = productionHouses.map(normalizeChannelTitle);

/**
 * Classify a video item as 'Audio' or 'Video' based on specified criteria.
 * @param {object} item - The video item from YouTube API response.
 * @returns {string} 'Audio' or 'Video' classification.
 */
function classifyVideo(item) {
  const title = normalizeText(item.snippet.title).replace(/\s+/g, '');
  const description = normalizeText(item.snippet.description);
  const channelTitle = normalizeChannelTitle(item.snippet.channelTitle);
  const channelId = item.snippet.channelId;

  logger.silly('[Step 0] Initializing variables:');
  logger.silly(`videoId: ${item.id.videoId}`);
  logger.silly(`Title: ${title}`);
  logger.silly(`Description: ${description}`);
  logger.silly(`Channel Title: ${channelTitle}`);
  logger.silly(`Channel ID: ${channelId}`);

  // Step 1: Check if description starts with 'provided to youtube by'
  if (description.startsWith('provided to youtube by')) {
    logger.silly(
      "[Step 1] Description starts with 'provided to youtube by'. Classifying as 'Audio'."
    );
    return 'Audio';
  }

  logger.silly(
    "[Step 1] Description does not start with 'provided to youtube by'. Proceeding to Step 2."
  );

  // Step 2: Check if title contains specified keywords
  const keywordsRegex = /(audio|lyrics|lyrical|lyric)/;
  const containsKeywords = keywordsRegex.test(title);

  logger.silly('[Step 2] Checking for keywords in title:');
  logger.silly(`Keywords Regex: ${keywordsRegex}`);
  logger.silly(`Contains Keywords: ${containsKeywords}`);

  if (!containsKeywords) {
    logger.silly(
      "[Step 2] Title does not contain relevant keywords. Classifying as 'Video'."
    );
    return 'Video';
  }

  logger.silly(
    '[Step 2] Title contains relevant keywords. Proceeding to Step 2c.'
  );

  // Step 2c: Fallback strategies
  logger.silly(
    '[Step 2c] Fallback strategy: Checking if title includes channel-specific variations.'
  );
  if (channelTitle && title.includes(channelTitle)) {
    logger.silly(
      "[Step 2c] Title matches channel-specific variations. Classifying as 'Audio'."
    );
    return 'Audio';
  }

  logger.silly(
    '[Step 2c] Title does not match channel-specific variations. Checking production houses.'
  );

  // ii. Check if channelTitle is a known production house
  const isProductionHouse = normalizedProductionHouses.includes(channelTitle);
  logger.silly(
    '[Step 2c] Checking if channel title is a known production house:'
  );
  logger.silly(`Is Production House: ${isProductionHouse}`);

  if (isProductionHouse) {
    logger.silly(
      "[Step 2c] Channel is a known production house. Classifying as 'Audio'."
    );
    return 'Audio';
  }

  // If none of the above, classify as 'Video'
  logger.silly("[Step 2c] None of the conditions met. Classifying as 'Video'.");
  return 'Video';
}

/**
 * Read a duration such as 'PT1H2M3S'.
 * @param {string} [duration] - The duration from YouTube.
 * @returns {number|undefined} The seconds. A live stream has no length, so it gets none.
 */
function parseDuration(duration) {
  const [, days, hours, minutes, seconds] =
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(duration) ||
    [];
  const total =
    Number(days || 0) * 86400 +
    Number(hours || 0) * 3600 +
    Number(minutes || 0) * 60 +
    Number(seconds || 0);
  return total || undefined;
}

/**
 * Build a track in the shape that the frontend uses.
 * @param {string} videoId - The ID of the video.
 * @param {object} snippet - The snippet of the video, with readable text.
 * @param {object} [details] - The video itself, which has the length and the audience. A search result has neither.
 * @returns {object} The track.
 */
function buildTrack(videoId, snippet, details) {
  return {
    videoId,
    title: snippet.title || 'Unknown Title',
    videoYear: snippet.publishedAt
      ? new Date(snippet.publishedAt).getFullYear()
      : 'Unknown Year',
    thumbnails: snippet.thumbnails,
    channelTitle: snippet.channelTitle || 'Unknown Channel',
    duration: parseDuration(details?.contentDetails?.duration),
    isMadeForKids: details?.status?.madeForKids,
  };
}

/**
 * Sort search results into songs and videos.
 * @param {object} apiResults - The answer to the search.
 * @param {object} [apiDetails] - The answer to a request for the same videos. Without it, the tracks have no duration.
 * @returns {object} The tracks.
 */
exports.processSearchResults = (apiResults, apiDetails = {}) => {
  const items = apiResults.items || [];
  const details = new Map(
    (apiDetails.items || []).map((item) => [item.id, item])
  );

  const audios = [];
  const videos = [];

  items.forEach((item) => {
    if (!item || !item.id || !item.id.videoId || !item.snippet) {
      logger.warn('Incomplete data for item, skipping');
      return;
    }

    // YouTube escapes characters in the text of search results, such as '&amp;' for '&'
    const snippet = {
      ...item.snippet,
      title: he.decode(item.snippet.title || ''),
      channelTitle: he.decode(item.snippet.channelTitle || ''),
      description: he.decode(item.snippet.description || ''),
    };

    const classification = classifyVideo({ ...item, snippet });

    const processedItem = {
      ...buildTrack(item.id.videoId, snippet, details.get(item.id.videoId)),
      description: snippet.description || 'No Description Available',
    };

    if (classification === 'Audio') {
      audios.push(processedItem);
    } else {
      videos.push(processedItem);
    }
  });

  return {
    youtube: {
      tracks: {
        audios,
        videos,
      },
      artists: [],
      albums: [],
      playlists: [],
    },
    // Similarly, the following for spotifyDataProcessor.js (once implemented.)
    // spotify: {
    //   tracks: {
    //     audios: [],
    //     videos: [],
    //   },
    //   artists: [],
    //   albums: [],
    //   playlists: [],
    // }
  };
};

// Unlike search results, these arrive with readable text. YouTube leaves out videos that no longer exist.
exports.processVideos = (apiResults) =>
  (apiResults.items || []).map((item) =>
    buildTrack(item.id, item.snippet, item)
  );

exports.processVideoDetails = (apiResults) => {
  // Extract required data from video details
  const item = apiResults.items && apiResults.items[0];
  if (!item) {
    logger.warn('No video details found');
    return {};
  }

  const duration = item.contentDetails.duration; // e.g., "PT3M33S"
  const maxresThumbnail = item.snippet.thumbnails.maxres;

  // noinspection UnnecessaryLocalVariableJS
  const processedDetails = {
    videoId: item.id,
    title: item.snippet.title || 'Unknown Title',
    duration,
    thumbnails: {
      maxres: maxresThumbnail,
    },
    // Additional fields can be added as needed
  };

  return processedDetails;
};

exports.processVideoStatistics = (videoStats, region) => {
  // noinspection UnnecessaryLocalVariableJS
  const formattedStats = {
    videoId: videoStats.id,
    likes: formatCount(videoStats.likes, region),
    viewCount: formatCount(videoStats.viewCount, region),
    dislikes: formatCount(videoStats.dislikes, region),
  };
  return formattedStats;
};
