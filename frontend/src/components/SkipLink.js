// components/SkipLink.js

/**
 * A link for keyboards that is visible only while it has the focus. It leaves the address alone, since the part after
 * '#' can hold a playlist.
 */
export default function SkipLink({ to, children }) {
  const handleClick = (event) => {
    event.preventDefault();
    document.getElementById(to).focus();
  };

  return (
    <a className="skipLink" href={`#${to}`} onClick={handleClick}>
      {children}
    </a>
  );
}
