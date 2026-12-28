// components/HeaderLogo.js
import PageLink from './PageLink';

/**
 * The logo above every page. Where there is little space, only its play button is shown.
 */
export default function HeaderLogo({ onNavigate }) {
  return (
    <PageLink
      to="/"
      onNavigate={onNavigate}
      className="logoLink"
      aria-label="Snyder home page"
    >
      <img
        className="logoMark"
        src="/logo-mark.png"
        width="120"
        height="120"
        alt=""
      />
      <img className="logo" src="/logo.png" width="800" height="240" alt="" />
    </PageLink>
  );
}
