import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { Exercises } from "@/components/Exercises";
import { LessonDone } from "@/components/LessonDone";
import { LessonSources } from "@/components/LessonSources";
import { VideoEmbed } from "@/components/VideoEmbed";
import { getLesson, listLessons } from "@/lib/content";
import type { Frontmatter } from "@/lib/types";

export function generateStaticParams() {
  return listLessons("ja").map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const found = getLesson("ja", slug);
  return { title: found ? `${found.lesson.title} — Belajar Bahasa` : "Belajar Bahasa" };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = getLesson("ja", slug);
  if (!found) notFound();

  const { lesson, body } = found;
  const { content } = await compileMDX<Frontmatter>({
    source: body,
    options: { parseFrontmatter: false, mdxOptions: { remarkPlugins: [remarkGfm] } },
  });

  const ordered = listLessons("ja");
  const index = ordered.findIndex((item) => item.slug === lesson.slug);
  const previous = index > 0 ? ordered[index - 1] : null;
  const next = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;
  const sources = lesson.sources ?? [];

  return (
    <article className="bento lesson">
      <div className="card span-12">
        <div className="chip-row">
          <span className="chip">Unit {lesson.unit}</span>
          <span className="chip">{lesson.type}</span>
          <span className="chip">{lesson.estimateMin} menit</span>
          <Link className="chip" href="/ja">
            Jepang N5
          </Link>
        </div>
        <h1>{lesson.title}</h1>
      </div>

      {lesson.objectives.length > 0 && (
        <section className="card span-12">
          <h2>Tujuan</h2>
          <ul>
            {lesson.objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="card span-12">
        <div className="prose">{content}</div>
      </div>

      <section className="card span-12">
        <Exercises items={lesson.exercises ?? []} drillId={lesson.slug} />
        <LessonDone slug={lesson.slug} />
      </section>

      {sources.length > 0 && (
        <section className="card span-12">
          {sources.map((source) => (
            <VideoEmbed key={source.url} source={source} />
          ))}
          <LessonSources sources={sources} />
        </section>
      )}

      <nav className="lesson-nav span-12">
        {previous ? <Link href={`/ja/${previous.slug}/`}>← {previous.title}</Link> : <span />}
        {next ? <Link href={`/ja/${next.slug}/`}>{next.title} →</Link> : <span />}
      </nav>
    </article>
  );
}
