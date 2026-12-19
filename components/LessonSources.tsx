import type { Source } from "@/lib/types";

export function LessonSources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;

  return (
    <section className="sources" aria-labelledby="sumber">
      <h2 id="sumber">Sumber</h2>
      <ul>
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} rel="noopener noreferrer" target="_blank">
              {source.title}
            </a>{" "}
            <span className="muted">
              — {source.channel}, YouTube, diakses {source.accessed}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted">
        Video disematkan lewat player resmi YouTube. Rangkuman dan penjelasan ditulis
        sendiri.
      </p>
    </section>
  );
}
