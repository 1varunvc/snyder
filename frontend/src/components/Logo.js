// components/Logo.js
import { useEffect, useState } from 'react';

const SEEN = 'snyder-logo-seen';

function wasSeen() {
  try {
    return window.sessionStorage.getItem(SEEN) !== null;
  } catch {
    return true;
  }
}

/**
 * The logo. The animated version plays once in a visit, and visitors who turn off motion get the still one.
 */
export default function Logo({ isAnimated = false }) {
  const [isStill] = useState(() => !isAnimated || wasSeen());

  useEffect(() => {
    if (isStill) return;
    try {
      window.sessionStorage.setItem(SEEN, '');
    } catch {
      // A blocked storage counts as seen, so this is reached only when it is full
    }
  }, [isStill]);

  return (
    <picture>
      {!isStill && (
        <source
          srcSet="/logo.webp"
          type="image/webp"
          media="(prefers-reduced-motion: no-preference)"
        />
      )}
      <img
        className="logo"
        src="/logo.png"
        width="800"
        height="240"
        alt="Snyder"
      />
    </picture>
  );
}
