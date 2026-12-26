// App.js
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Footer from './components/Footer';
import Logo from './components/Logo';
import NowPlaying from './components/NowPlaying';
import Results from './components/Results';
import SearchBar from './components/SearchBar';
import { QueueProvider, useQueue } from './context/QueueContext';
import './App.css';

// The query is kept in the address, so a search can be shared and the back button works
const readQuery = () =>
  (new URLSearchParams(window.location.search).get('q') || '').trim();

function Page() {
  const [query, setQuery] = useState(readQuery);
  const [attempt, setAttempt] = useState(0);
  const headingRef = useRef(null);
  const { tracks } = useQueue();

  useEffect(() => {
    const handlePopState = () => setQuery(readQuery());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Changing the address without loading a new page keeps the music playing
  const goTo = (nextQuery) => {
    if (nextQuery !== query) {
      const address = nextQuery ? `/?q=${encodeURIComponent(nextQuery)}` : '/';
      window.history.pushState(null, '', address);
    }

    // The new heading has to be on the page before it can take the focus
    flushSync(() => {
      setQuery(nextQuery);
      setAttempt((previous) => previous + 1);
    });
    headingRef.current.focus();
    window.scrollTo(0, 0);
  };

  const goHome = (event) => {
    event.preventDefault();
    goTo('');
  };

  return (
    <div className={tracks.length ? 'page hasPlayer' : 'page'}>
      <div className="content">
        {query ? (
          <>
            <header className="header">
              <a href="/" onClick={goHome}>
                <Logo />
              </a>
              <SearchBar query={query} onSearch={goTo} />
            </header>
            <main className="results">
              <h1 className="visuallyHidden" ref={headingRef} tabIndex={-1}>
                Results for {query}
              </h1>
              <Results query={query} attempt={attempt} />
            </main>
          </>
        ) : (
          <main className="home">
            <h1 ref={headingRef} tabIndex={-1}>
              <Logo isAnimated />
            </h1>
            <SearchBar query="" onSearch={goTo} />
          </main>
        )}
        <Footer />
      </div>
      {tracks.length > 0 && <NowPlaying />}
    </div>
  );
}

export default function App() {
  return (
    <QueueProvider>
      <Page />
    </QueueProvider>
  );
}
