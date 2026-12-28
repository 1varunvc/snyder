// components/SongCover.js
import SongTitle from './SongTitle';

/**
 * A song as a picture with its name below. The whole of it is one button.
 */
export default function SongCover({ track, isCurrent, hasArtist, onClick }) {
  return (
    <button
      type="button"
      className="songCover"
      aria-current={isCurrent || undefined}
      onClick={onClick}
    >
      <img src={track.thumbnails.medium.url} alt="" loading="lazy" />
      <span className="trackTitle">
        <SongTitle track={track} />
      </span>
      {hasArtist && <span className="trackDetails">{track.channelTitle}</span>}
    </button>
  );
}
