// components/Logo.js

/**
 * The logo. The animated version plays once, and visitors who turn off motion get the still one.
 * The compact version is only the round mark on a phone, where the search bar needs the space.
 */
export default function Logo({ isAnimated = false, isCompact = false }) {
  return (
    <picture>
      {isCompact && (
        <source
          srcSet="/favicon.svg"
          type="image/svg+xml"
          media="(max-width: 29.99rem)"
        />
      )}
      {isAnimated && (
        <source
          srcSet="/logo.webp"
          type="image/webp"
          media="(prefers-reduced-motion: no-preference)"
        />
      )}
      <img className="logo" src="/logo.png" alt="Snyder" />
    </picture>
  );
}
