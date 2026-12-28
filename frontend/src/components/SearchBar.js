// components/SearchBar.js
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { findSaved } from '../library/libraryStorage';
import { forgetSearch, forgetSearches, loadSearches } from '../searchHistory';
import useShortcut from '../useShortcut';
import Icon from './Icon';
import SongTitle from './SongTitle';

const MATCH_LIMIT = 5;

/**
 * The search field. It offers the last searches, and while the visitor types, the saved songs that match.
 * @param {string} [hint] - The text of the empty field.
 */
export default function SearchBar({
  query,
  onSearch,
  hint = 'Song or artist',
}) {
  const [text, setText] = useState(query);
  const [isOpen, setIsOpen] = useState(false);
  const [searches, setSearches] = useState([]);
  const { library } = useLibrary();
  const { choose } = useQueue();
  const formRef = useRef(null);
  const inputRef = useRef(null);

  // Follow the address when the visitor goes back or forward
  useEffect(() => setText(query), [query]);

  // Typing replaces the old search
  useShortcut('/', () => {
    inputRef.current.focus();
    inputRef.current.select();
  });

  const search = (words) => {
    setIsOpen(false);
    setText(words);
    onSearch(words);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (text.trim()) search(text.trim());
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'Escape' || !isOpen) return;
    event.preventDefault(); // Some browsers would also empty the field
    inputRef.current.focus();
    setIsOpen(false);
  };

  // Nothing is typed yet while the field still shows the search of this page
  const isTyping = text.trim() !== '' && text !== query;
  const matches = isTyping ? findSaved(library, text, MATCH_LIMIT) : [];
  const hasPanel = isOpen && (isTyping ? matches : searches).length > 0;

  const forget = (words) => {
    if (words) forgetSearch(words);
    else forgetSearches();
    setSearches(loadSearches());
    inputRef.current.focus();
  };

  return (
    // The keys work on every control of the form
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      className="searchBar"
      role="search"
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (!formRef.current.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <div className="searchField">
        <input
          type="search"
          ref={inputRef}
          aria-keyshortcuts="/"
          aria-label="Search for a song or an artist"
          placeholder={hint}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={text}
          onFocus={() => {
            setSearches(loadSearches());
            setIsOpen(true);
          }}
          onChange={(event) => {
            setText(event.target.value);
            setIsOpen(true);
          }}
        />
        {text && (
          <button
            type="button"
            className="iconButton"
            aria-label="Clear the search"
            title="Clear"
            onClick={() => {
              setText('');
              inputRef.current.focus();
            }}
          >
            <Icon name="close" />
          </button>
        )}
        <button
          type="submit"
          className={text ? 'iconButton submit hasText' : 'iconButton submit'}
          aria-label="Search"
          title="Search"
        >
          <Icon name="search" />
        </button>
      </div>

      {hasPanel && (
        // Safari takes the focus out of the form when a button is pressed, which would close the panel too early
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
          className="searchPanel"
          onMouseDown={(event) => event.preventDefault()}
        >
          <div className="panelHeader">
            <span>{isTyping ? 'Saved songs' : 'Recent searches'}</span>
            {!isTyping && (
              <button
                type="button"
                className="quietButton"
                onClick={() => forget()}
              >
                Clear all
              </button>
            )}
          </div>
          <ul>
            {isTyping
              ? matches.map((track, i) => (
                  <li key={track.videoId}>
                    <button
                      type="button"
                      className="panelRow"
                      onClick={() => {
                        choose(matches, i);
                        setIsOpen(false);
                        inputRef.current.blur(); // Puts the keyboard of a phone away
                      }}
                    >
                      <Icon name="play" />
                      <span className="buttonName">
                        <SongTitle track={track} />
                      </span>
                    </button>
                  </li>
                ))
              : searches.map((words) => (
                  <li key={words}>
                    <button
                      type="button"
                      className="panelRow"
                      onClick={() => search(words)}
                    >
                      <Icon name="history" />
                      <span className="buttonName">{words}</span>
                    </button>
                    <button
                      type="button"
                      className="iconButton"
                      aria-label={`Forget the search for ${words}`}
                      title="Forget this search"
                      onClick={() => forget(words)}
                    >
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
          </ul>
        </div>
      )}
    </form>
  );
}
