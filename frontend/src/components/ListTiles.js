// components/ListTiles.js
import { useLibrary } from '../context/LibraryContext';
import { useQueue } from '../context/QueueContext';
import { countSongs } from '../formatTime';
import { idsOf, nameOf } from '../library/libraryReducer';
import { tracksOf } from '../library/libraryStorage';
import Icon from './Icon';
import PageLink from './PageLink';

const coverOf = (videoId) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

/**
 * Lists of the library with their pictures. Each one opens its page or plays at once.
 * @param {string[]} lists - 'favorites', 'recent', or the IDs of playlists.
 */
export default function ListTiles({ lists, onNavigate }) {
  const { library, hasFailed } = useLibrary();
  const { dispatch } = useQueue();

  return (
    <ul className="tiles">
      {lists.map((list) => {
        const name = nameOf(library, list);
        const videoIds = idsOf(library, list);
        const tracks = tracksOf(library, videoIds, hasFailed);
        // Four pictures fill the space of one without being cut
        const covers = videoIds.slice(0, videoIds.length < 4 ? 1 : 4);
        return (
          <li key={list} className="tile">
            <PageLink to={`/?library=${list}`} onNavigate={onNavigate}>
              <span
                className={
                  covers.length > 1 ? 'tileCover isMosaic' : 'tileCover'
                }
              >
                {covers.map((videoId) => (
                  <img
                    key={videoId}
                    src={coverOf(videoId)}
                    alt=""
                    loading="lazy"
                  />
                ))}
                {!covers.length && (
                  <Icon name={list === 'favorites' ? 'heart' : 'library'} />
                )}
              </span>
              <span className="tileName">{name}</span>{' '}
              <span className="trackDetails">
                {countSongs(videoIds.length)}
              </span>
            </PageLink>
            {tracks.length > 0 && (
              <button
                type="button"
                className="iconButton tilePlay"
                aria-label={`Play ${name}`}
                title="Play"
                onClick={() => dispatch({ type: 'play', tracks, index: 0 })}
              >
                <Icon name="play" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
