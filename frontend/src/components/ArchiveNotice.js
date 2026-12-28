// components/ArchiveNotice.js

// A link that replaced this page would stop the music
export default function ArchiveNotice() {
  return (
    <p className="successor">
      The project is archived and may not receive further updates. Explore{' '}
      <a
        href="https://github.com/MetrolistGroup/Metrolist#readme"
        target="_blank"
        rel="noopener noreferrer"
      >
        Metrolist
      </a>{' '}
      here.
    </p>
  );
}
