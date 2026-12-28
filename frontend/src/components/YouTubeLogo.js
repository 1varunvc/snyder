// components/YouTubeLogo.js

// YouTube asks for this logo wherever its videos are listed, at least 20 pixels high and linked to YouTube.
// The link opens a new tab, since leaving this page would stop the music.
export default function YouTubeLogo() {
  return (
    <a
      className="youtubeLogo"
      href="https://www.youtube.com"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        src="/developed-with-youtube.png"
        width="496"
        height="61"
        alt="Developed with YouTube"
      />
      <span className="visuallyHidden"> (opens in a new tab)</span>
    </a>
  );
}
