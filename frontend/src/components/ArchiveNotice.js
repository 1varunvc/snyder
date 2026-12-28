// components/ArchiveNotice.js

// A link that replaced this page would stop the music
export default function ArchiveNotice() {
  return (
    <p className="successor">
      The project is archived and may not receive further updates. Review the{' '}
      <a
        href="https://github.com/1varunvc/snyder"
        target="_blank"
        rel="noopener noreferrer"
      >
        source code
      </a>
      , or explore{' '}
      <a
        href="https://github.com/MetrolistGroup/Metrolist#readme"
        target="_blank"
        rel="noopener noreferrer"
      >
        Metrolist
      </a>
      .
    </p>
  );
}
