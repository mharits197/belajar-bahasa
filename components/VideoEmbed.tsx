"use client";

import { useState } from "react";
import type { Source } from "@/lib/types";
import { youtubeId } from "@/lib/video";

export function VideoEmbed({ source }: { source: Source }) {
  const [playing, setPlaying] = useState(false);
  const id = youtubeId(source.url);

  if (!id || source.embed === false) {
    return (
      <p className="sources">
        <a href={source.url} rel="noopener noreferrer" target="_blank">
          Tonton video: {source.title}
        </a>{" "}
        <span className="muted">({source.channel})</span>
      </p>
    );
  }

  return (
    <figure className="video">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={source.title}
          width="640"
          height="360"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="video-thumb">
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            width="480"
            height="360"
            loading="lazy"
          />
          <span className="video-play">Putar video</span>
        </button>
      )}
      <figcaption className="muted">
        {source.title} — {source.channel}
      </figcaption>
    </figure>
  );
}
