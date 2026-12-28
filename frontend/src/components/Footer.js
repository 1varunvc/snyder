// components/Footer.js

const LINKS = [
  ['GitHub', 'https://github.com/1varunvc/snyder'],
  ['One Music', 'https://one-music-varun.netlify.app'],
  ['Metrolist', 'https://github.com/MetrolistGroup/Metrolist'],
  ['Privacy', '/privacy.html'],
  ['YouTube Terms of Service', 'https://www.youtube.com/t/terms'],
];

// A link that replaced this page would stop the music
export default function Footer() {
  return (
    <footer className="footer">
      {LINKS.map(([name, address]) => (
        <a key={name} href={address} target="_blank" rel="noopener noreferrer">
          {name}
          <span className="visuallyHidden"> (opens in a new tab)</span>
        </a>
      ))}
    </footer>
  );
}
