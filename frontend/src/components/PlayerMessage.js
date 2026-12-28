// components/PlayerMessage.js

/**
 * Say why a song does not play. YouTube reports the reason as a number.
 */
function describeFailure(title, code) {
  if (code === 101 || code === 150) {
    return `The owner of "${title}" does not allow it on other sites.`;
  }
  if (code === 100) {
    return `"${title}" was removed from YouTube or made private.`;
  }
  return `"${title}" could not be played.`;
}

function describeSkipped(skipped) {
  if (!skipped.length) return '';
  if (skipped.length > 1) {
    return `${skipped.length} songs could not be played and were skipped.`;
  }
  const [{ title, code }] = skipped;
  return `${describeFailure(title, code)} It was skipped.`;
}

/**
 * Everything that keeps the music from going on, below the controls, since nothing may cover the video.
 */
export default function PlayerMessage({
  track,
  player,
  skipped,
  isOver,
  onPlayAgain,
}) {
  const hasFailed = player.status === 'failed';
  let text = describeSkipped(skipped);

  if (player.isBlocked) {
    text =
      "YouTube's player did not load. An ad blocker, a privacy extension, or the connection may be stopping it.";
  } else if (hasFailed) {
    text = describeFailure(track.title, player.errorCode);
  } else if (isOver) {
    text = 'That was the last song.';
  }

  return (
    <div className="playerMessage">
      <p role="status">{text}</p>
      {player.isBlocked && (
        <button type="button" className="button" onClick={player.retry}>
          Try again
        </button>
      )}
      {(player.isBlocked || hasFailed) && (
        <a
          className="button"
          href={`https://www.youtube.com/watch?v=${track.videoId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open on YouTube
        </a>
      )}
      {isOver && !player.isBlocked && (
        <button type="button" className="button" onClick={onPlayAgain}>
          Play again from the start
        </button>
      )}
    </div>
  );
}
