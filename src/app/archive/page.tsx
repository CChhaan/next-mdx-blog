export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, getArchive } from "@/lib/content";
import { postHref, TYPE_LABELS } from "@/components/post-card";

export const metadata: Metadata = { title: "归档" };

export default async function ArchivePage() {
  const archive = await getArchive();
  const total = archive.reduce((sum, m) => sum + m.posts.length, 0);

  return (
    <div className="container-blog max-w-[var(--container-narrow)] py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">归档</h1>
        <p className="mt-2 text-muted-foreground">
          共 {archive.length} 个月份、{total} 篇内容。按年月分组，方便回溯。
        </p>
      </header>

      {archive.length > 0 ? (
        <ol className="relative space-y-10 border-l border-border pl-8">
          {archive.map((month) => (
            <li key={month.key} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full border-2 border-background bg-accent"
              />
              <h2 className="mb-2 flex items-baseline gap-2 text-lg font-semibold">
                {month.label}
                <span className="text-sm font-normal text-muted-foreground">
                  {month.posts.length} 篇
                </span>
              </h2>
              <ul className="space-y-1">
                {month.posts.map((post) => (
                  <li key={`${post.type}-${post.slug}`}>
                    <Link
                      href={postHref(post)}
                      className="group flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted hover:text-primary"
                    >
                      <span className="truncate">{post.frontmatter.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDate(post.frontmatter.date)} ·{" "}
                        {TYPE_LABELS[post.type]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          还没有内容。
        </p>
      )}
    </div>
  );
}