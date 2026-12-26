// components/Icon.js

const PATHS = {
  play: 'M7 4v16l13-8z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  previous: 'M5 4h3v16H5zM20 4v16L9 12z',
  next: 'M16 4h3v16h-3zM4 4v16l11-8z',
  add: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  remove: 'M5 11h14v2H5z',
  up: 'M12 7l7 7-1.4 1.4-5.6-5.6-5.6 5.6L5 14z',
  down: 'M12 17l-7-7 1.4-1.4 5.6 5.6 5.6-5.6L19 10z',
  shuffle:
    'M17 3l4 4-4 4V8h-1.8l-8 9H3v-2h3.3l8-9H17zM3 6h4.2l2.6 2.9-1.4 1.5L6.3 8H3zM12 13.8l1.4-1.5 1.8 2.7H17v-3l4 4-4 4v-3h-2.7z',
  check: 'M9 16.2l-3.6-3.6L4 14l5 5L20 8l-1.4-1.4z',
  heart:
    'M12 20.5l-1.3-1.2C5.9 15 2.8 12.2 2.8 8.7 2.8 5.9 5 3.8 7.7 3.8c1.6 0 3.2.7 4.3 2 1.1-1.3 2.7-2 4.3-2 2.7 0 4.9 2.1 4.9 4.9 0 3.5-3.1 6.3-7.9 10.6z',
  library: 'M4 4h2.5v16H4zM8.5 4H11v16H8.5zM13.5 4.7l2.4-.6 4.1 15.3-2.4.6z',
  search:
    'M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
};

// The button around an icon carries the label, so the icon itself is hidden from screen readers
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
