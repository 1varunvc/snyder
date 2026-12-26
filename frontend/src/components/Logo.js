// components/Logo.js

/**
 * The logo. The animated version plays once, and visitors who turn off motion get the still one.
 */
export default function Logo({ isAnimated = false }) {
  return (
    <picture>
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
