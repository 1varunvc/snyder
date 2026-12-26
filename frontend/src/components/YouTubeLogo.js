// components/YouTubeLogo.js

// YouTube asks for this logo wherever its videos are listed, at least 20 pixels high and linked to YouTube
export default function YouTubeLogo() {
  return (
    <a className="youtubeLogo" href="https://www.youtube.com">
      <img
        src="/developed-with-youtube.png"
        width="496"
        height="61"
        alt="Developed with YouTube"
      />
    </a>
  );
}
