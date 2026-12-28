// components/Footer.js
import ArchiveNotice from './ArchiveNotice';

const PROJECTS = [
  ['GitHub', 'https://github.com/1varunvc/snyder'],
  ['Metrolist', 'https://github.com/MetrolistGroup/Metrolist'],
];
const OTHERS = [
  ['One Music', 'https://one-music-varun.netlify.app'],
  ['Privacy', '/privacy.html'],
  ['YouTube Terms of Service', 'https://www.youtube.com/t/terms'],
];

/**
 * The links at the end of every page. The archive notice links the two projects itself, so they are not listed with it.
 */
export default function Footer({ hasNotice }) {
  const links = hasNotice ? OTHERS : [...PROJECTS, ...OTHERS];

  return (
    <footer className="footer">
      {/* A link that replaced this page would stop the music */}
      {links.map(([name, address]) => (
        <a key={name} href={address} target="_blank" rel="noopener noreferrer">
          {name}
          <span className="visuallyHidden"> (opens in a new tab)</span>
        </a>
      ))}
      {hasNotice && <ArchiveNotice />}
    </footer>
  );
}
