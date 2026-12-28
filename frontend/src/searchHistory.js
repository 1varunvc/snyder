// searchHistory.js
import { readSaved, writeSaved } from './storage';

const NAME = 'searches';
const LIMIT = 6;

/**
 * The same words in another letter case are the same search. Using one form saves some of the 100 searches a day,
 * since the stored answers are found by the exact text.
 */
export const normalizeQuery = (query) =>
  query.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * @returns {string[]} The last searches that found something, with the newest first.
 */
export function loadSearches() {
  const saved = readSaved(NAME);
  return Array.isArray(saved)
    ? saved.filter((query) => typeof query === 'string').slice(0, LIMIT)
    : [];
}

const without = (query) =>
  loadSearches().filter(
    (other) => normalizeQuery(other) !== normalizeQuery(query)
  );

export const rememberSearch = (query) =>
  writeSaved(NAME, [query, ...without(query)].slice(0, LIMIT));

export const forgetSearch = (query) => writeSaved(NAME, without(query));

export const forgetSearches = () => writeSaved(NAME, null);
