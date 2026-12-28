// components/ArchiveNotice.js

// A link that replaced this page would stop the music
export default function ArchiveNotice() {
  return (
    <p className="successor">
      The project is archived and may not receive further updates. For a
      complete experience, consider exploring options like &apos;
      <a
        href="https://github.com/MetrolistGroup/Metrolist"
        target="_blank"
        rel="noopener noreferrer"
      >
        Metrolist
        <span className="visuallyHidden"> (opens in a new tab)</span>
      </a>
      .&apos;
    </p>
  );
}
