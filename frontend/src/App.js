// App.js
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Footer from './components/Footer';
import Icon from './components/Icon';
import Library from './components/Library';
import LibraryList from './components/LibraryList';
import Logo from './components/Logo';
import NowPlaying from './components/NowPlaying';
import PageLink from './components/PageLink';
import Results from './components/Results';
import SearchBar from './components/SearchBar';
import SharedPlaylist from './components/SharedPlaylist';
import { LibraryProvider } from './context/LibraryContext';
import { QueueProvider, useQueue } from './context/QueueContext';
import { ToastProvider } from './context/ToastContext';
import { readPlaylistLink } from './library/playlistLink';
import './App.css';

// The address decides which page is shown, so a page can be shared and the back button works
const readPage = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    query: (params.get('q') || '').trim(),
    list: params.get('library'), // Null on every other page, and empty for the library itself
    shared: readPlaylistLink(window.location.hash),
  };
};

function Page() {
  const [page, setPage] = useState(readPage);
  const [attempt, setAttempt] = useState(0);
  const [answers] = useState(() => new Map());
  const headingRef = useRef(null);
  const { tracks } = useQueue();

  useEffect(() => {
    const handlePopState = () => setPage(readPage());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Changing the address without loading a new page keeps the music playing
  const goTo = (path) => {
    const address = new URL(path, window.location.origin).href;
    if (address !== window.location.href) {
      window.history.pushState(null, '', address);
    }

    // The new heading has to be on the page before it can take the focus
    flushSync(() => {
      setPage(readPage());
      setAttempt((previous) => previous + 1);
    });
    headingRef.current.focus();
    window.scrollTo(0, 0);
  };

  // An installed app has no address bar, so the link of a playlist can be pasted into the search bar
  const search = (text) => {
    const [, playlist] = text.split('/#playlist=');
    goTo(
      playlist === undefined
        ? `/?q=${encodeURIComponent(text)}`
        : `/#playlist=${playlist}`
    );
  };

  const { query, list, shared } = page;
  const navigation = { headingRef, onNavigate: goTo };
  let content = null;

  if (shared) {
    content = <SharedPlaylist {...shared} {...navigation} attempt={attempt} />;
  } else if (list) {
    content = <LibraryList key={list} list={list} {...navigation} />;
  } else if (list === '') {
    content = <Library {...navigation} />;
  } else if (query) {
    content = (
      <>
        <h1 className="visuallyHidden" ref={headingRef} tabIndex={-1}>
          Results for {query}
        </h1>
        <Results
          key={query}
          query={query}
          attempt={attempt}
          answers={answers}
        />
      </>
    );
  }

  return (
    <div className={tracks.length ? 'page hasPlayer' : 'page'}>
      <div className="content">
        {content ? (
          <>
            <header className="header">
              <PageLink to="/" onNavigate={goTo} className="logoLink">
                <Logo isCompact />
              </PageLink>
              <SearchBar query={query} onSearch={search} />
              <PageLink
                to="/?library"
                onNavigate={goTo}
                className="iconButton"
                aria-label="Library"
                title="Library"
              >
                <Icon name="library" />
              </PageLink>
            </header>
            {/* A new key lets every page ease in */}
            <main className="results" key={shared?.name || list || query}>
              {content}
            </main>
          </>
        ) : (
          <main className="home">
            <h1 ref={headingRef} tabIndex={-1}>
              <Logo isAnimated />
            </h1>
            <SearchBar query="" onSearch={search} />
            <PageLink to="/?library" onNavigate={goTo} className="libraryLink">
              Library
            </PageLink>
            <p className="successor">
              Snyder is complete. For a music app that is still growing, try{' '}
              <a href="https://github.com/MetrolistGroup/Metrolist">
                Metrolist
              </a>
              , made by enthusiasts for Android, iOS, and desktop.
            </p>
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
    <LibraryProvider>
      <QueueProvider>
        <ToastProvider>
          <Page />
        </ToastProvider>
      </QueueProvider>
    </LibraryProvider>
  );
}
