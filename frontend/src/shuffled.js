// shuffled.js

/**
 * @param {Array} list - Any list. It stays as it is.
 * @returns {Array} The same items in a random order. Every order is equally likely.
 */
export default function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
