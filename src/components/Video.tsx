import { useState } from 'react';
import type { Video as V } from '../data/catalog';

/**
 * Click-to-play YouTube embed. Uses youtube-nocookie.com and only loads the player after a click,
 * so no YouTube cookies or tracking happen just by visiting the page (important for a kids' site).
 */
export function Video({ video }: { video: V }) {
  const [play, setPlay] = useState(false);
  return (
    <figure className="video">
      <div className="video-frame">
        {play ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button className="video-thumb" onClick={() => setPlay(true)} aria-label={`Play ${video.title}`}>
            <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" />
            <span className="play">▶</span>
          </button>
        )}
      </div>
      <figcaption>
        <b>{video.title}</b>
        <span className="muted"> · {video.channel}</span>
      </figcaption>
    </figure>
  );
}

export function VideoPlaceholder() {
  return (
    <div className="video placeholder">
      <div className="video-frame ph">🎬<span>Your video here</span></div>
      <figcaption className="muted small">Add a YouTube ID in <code>src/data/catalog.ts</code></figcaption>
    </div>
  );
}
