// App.js
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import ErrorPage from './components/ErrorPage';
import Footer from './components/Footer';
import HeaderLogo from './components/HeaderLogo';
import Home from './components/Home';
import Icon from './components/Icon';
import Library from './components/Library';
import LibraryList from './components/LibraryList';
import Logo from './components/Logo';
import NowPlaying from './components/NowPlaying';
import PageLink from './components/PageLink';
import Results from './components/Results';
import SearchBar from './components/SearchBar';
import SharedPlaylist from './components/SharedPlaylist';
import SkipLink from './components/SkipLink';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { QueueProvider, useQueue } from './context/QueueContext';
import { ToastProvider } from './context/ToastContext';
import { pickHint } from './data/handPicked';
import { nameOf } from './library/libraryReducer';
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
  const [homeHint] = useState(pickHint);
  const headingRef = useRef(null);
  const { tracks, index, isPlaying } = useQueue();
  const { library } = useLibrary();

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
  const isHome = !shared && list === null && !query;
  const isReturning =
    library.favorites.length +
      library.recent.length +
      library.playlists.length >
    0;

  // The browser history and a bookmark need the name of the page, and a tab in the background needs the song
  const listName = list ? nameOf(library, list) : 'Library';
  const pageName =
    shared?.name || (list === null ? query : listName) || 'Snyder';
  const title = isPlaying && tracks[index] ? tracks[index].title : pageName;
  useEffect(() => {
    document.title = title === 'Snyder' ? title : `${title} | Snyder`;
  }, [title]);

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
          onRetry={() => goTo(window.location.href)}
          onNavigate={goTo}
        />
      </>
    );
  } else if (isReturning) {
    content = <Home {...navigation} />;
  }

  return (
    <div className={tracks.length ? 'page hasPlayer' : 'page'}>
      <SkipLink to="main">Skip to the page</SkipLink>
      {tracks.length > 0 && <SkipLink to="player">Skip to the player</SkipLink>}
      <div className="content">
        {content ? (
          <>
            <header className={isHome ? 'header isHome' : 'header'}>
              <HeaderLogo onNavigate={goTo} />
              <SearchBar
                query={query}
                onSearch={search}
                hint={isHome ? homeHint : undefined}
              />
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
            <main
              id="main"
              className="results"
              tabIndex={-1}
              key={shared?.name || list || query}
            >
              {content}
            </main>
          </>
        ) : (
          <main id="main" className="home" tabIndex={-1}>
            <h1 ref={headingRef} tabIndex={-1}>
              <Logo isAnimated />
            </h1>
            <SearchBar query="" onSearch={search} hint={homeHint} />
            <PageLink to="/?library" onNavigate={goTo} className="button">
              <Icon name="library" />
              Library
            </PageLink>
          </main>
        )}
        <Footer hasNotice={isHome} />
      </div>
      {tracks.length > 0 && <NowPlaying />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorPage>
      <LibraryProvider>
        <QueueProvider>
          <ToastProvider>
            <Page />
          </ToastProvider>
        </QueueProvider>
      </LibraryProvider>
    </ErrorPage>
  );
}
