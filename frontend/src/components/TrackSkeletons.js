// components/TrackSkeletons.js

/**
 * Grey rows in the shape of tracks, shown while the real ones load. A status message tells screen readers the same.
 */
export default function TrackSkeletons({ count = 6 }) {
  return (
    <div className="skeletons" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton">
          <span className="skeletonImage" />
          <span className="skeletonText" />
        </div>
      ))}
    </div>
  );
}
