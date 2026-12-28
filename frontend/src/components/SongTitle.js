// components/SongTitle.js

// 'ImagineDragonsVEVO' and 'Imagine Dragons - Topic' both belong to 'Imagine Dragons'
const plain = (name) =>
  name
    .toLowerCase()
    .replace(/( - topic|vevo)$/, '')
    .replace(/[^\p{L}\p{N}]/gu, '');

const LABEL =
  /\s*[([][^()[\]]*\b(official|video|audio|lyrics?|visuali[sz]er)\b[^()[\]]*[)\]]\s*$/i;

/**
 * Find the name of the song inside the title of a video.
 * @param {object} track - The track.
 * @returns {string[]} What comes before the name, the name, and what comes after it. Together they are the title.
 */
export function splitTitle({ title, channelTitle }) {
  const dash = title.indexOf(' - ');
  const artist = plain(title.slice(0, Math.max(dash, 0)));
  const start = artist && artist === plain(channelTitle) ? dash + 3 : 0;

  const label = LABEL.exec(title.slice(start));
  const end = label?.index ? start + label.index : title.length;
  return [title.slice(0, start), title.slice(start, end), title.slice(end)];
}

/**
 * The title of a video with the name of the song in front. YouTube does not allow an app to change a title, so the
 * artist and labels such as '(Official Video)' stay and only step back.
 */
export default function SongTitle({ track }) {
  const [before, name, after] = splitTitle(track);
  return (
    <>
      {before && <span className="titleExtra">{before}</span>}
      <span className="titleName">{name}</span>
      {after && <span className="titleExtra">{after}</span>}
    </>
  );
}
