// data/handPicked.js

const handPicked = (videoId, title, videoYear) => ({
  videoId,
  title,
  videoYear,
  channelTitle: 'Imagine Dragons',
  thumbnails: {
    medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
  },
});

/**
 * Songs to play when search is unavailable, in the same shape as the search results.
 * They answer 'Imagine Dragons', the example query in backend/docs/TESTING.md.
 */
export default [
  handPicked('7wtfhZwyrcc', 'Believer', 2017),
  handPicked('fKopy74weus', 'Thunder', 2017),
  handPicked('mWRsgZuwf_8', 'Demons', 2013),
  handPicked('ktvTqknDobU', 'Radioactive', 2012),
  handPicked('gOsM-DYAEhY', 'Whatever It Takes', 2017),
  handPicked('TO-_3tck2tg', 'Bones', 2022),
];
