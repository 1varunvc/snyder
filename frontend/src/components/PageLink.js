// components/PageLink.js

/**
 * A link to another page of Snyder. Changing the page without loading a new one keeps the music playing.
 */
export default function PageLink({ to, onNavigate, children, ...props }) {
  const handleClick = (event) => {
    // A click that opens a new tab stays with the browser
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onNavigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
