// useHeldOrder.js
import { useState } from 'react';

/**
 * Keep a list in the order that it had when the page was opened. Every song that starts goes to the top of the
 * recently played ones, which would move the rows while somebody reaches for one.
 * @param {string[]} ids - The list as it is now.
 * @returns {string[]} The songs that are still in it, in the earlier order. A list that was empty follows the new one.
 */
export default function useHeldOrder(ids) {
  const [held] = useState(ids);
  const kept = held.filter((id) => ids.includes(id));
  return kept.length ? kept : ids;
}
