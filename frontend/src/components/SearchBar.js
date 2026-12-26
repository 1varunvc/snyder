// components/SearchBar.js
import { useEffect, useRef, useState } from 'react';
import useShortcut from '../useShortcut';
import Icon from './Icon';

export default function SearchBar({ query, onSearch }) {
  const [text, setText] = useState(query);
  const inputRef = useRef(null);

  // Follow the address when the visitor goes back or forward
  useEffect(() => setText(query), [query]);

  useShortcut('/', () => inputRef.current.focus());

  const handleSubmit = (event) => {
    event.preventDefault();
    if (text.trim()) onSearch(text.trim());
  };

  return (
    <form className="searchBar" role="search" onSubmit={handleSubmit}>
      <input
        type="search"
        ref={inputRef}
        aria-keyshortcuts="/"
        aria-label="Search for a song or an artist"
        placeholder="Search for a song or an artist"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" aria-label="Search">
        <Icon name="search" />
      </button>
    </form>
  );
}
