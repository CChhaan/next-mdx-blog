import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { encodeSegment, formatDate, type Post } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { Giscus } from "@/components/giscus";
import { TYPE_LABELS } from "@/components/post-card";
import { extractHeadings, rehypeHeadingIds } from "@/lib/headings";
import { TocSidebar } from "@/components/toc-sidebar";
import { ArticleEditButton } from "@/components/article-edit";
import { getNotePracticeStats } from "@/lib/practice-db";

export async function PostDetail({ post }: { post: Post }) {
  const { title, date, category, tags, summary } = post.frontmatter;
  const toc = extractHeadings(post.content);
  const hasToc = toc.length > 0;
  const stats = post.type === "notes" ? await getNotePracticeStats(post.slug) : null;

  const header = (
    <>
      <header>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {TYPE_LABELS[post.type]} ·{" "}
            <time dateTime={date}>{formatDate(date)}</time>
          </p>
          <ArticleEditButton post={post} />
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>

        {(category || tags?.length) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {category && (
              <Badge variant="accent">
                <Link href={`/category/${encodeSegment(category)}`}>
                  {category}
                </Link>
              </Badge>
            )}
            {(tags ?? []).map((tag) => (
              <Badge key={tag} variant="muted">
                <Link href={`/tags/${encodeSegment(tag)}`}>#{tag}</Link>
              </Badge>
            ))}
          </div>
        )}
      </header>

      {summary && (
        <div className="mt-6 border-l-4 border-accent bg-muted px-4 py-3 text-sm text-muted-foreground">
          {summary}
        </div>
      )}

      {stats && stats.totalAttempts > 0 && (
        <div className="mt-6 rounded-lg border border-border bg-card px-4 py-3 text-sm">
          <p className="mb-1 font-medium text-muted-foreground">练习统计</p>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>练习次数：{stats.totalAttempts}</span>
            <span>出题次数：{stats.totalQuestions}</span>
            <span>正确率：{Math.round((stats.correctCount / stats.totalQuestions) * 100)}%</span>
            {stats.lastPracticeDate && <span>上次练习：{stats.lastPracticeDate}</span>}
          </div>
        </div>
      )}

      <div className="mdx-content mt-8">
        <MDXRemote
          source={post.content}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkGfm],
              rehypePlugins: [rehypeHeadingIds],
            },
          }}
        />
      </div>

      <Giscus />
    </>
  );

  return (
    <div className="container-blog py-10">
      {hasToc ? (
        <div className="lg:grid lg:grid-cols-[minmax(0,168px)_minmax(0,1fr)] lg:gap-10">
          <aside className="hidden lg:block">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-4">
              <TocSidebar items={toc} />
            </div>
          </aside>
          <article className="min-w-0 max-w-[46rem]">{header}</article>
        </div>
      ) : (
        <article className="mx-auto max-w-[46rem]">{header}</article>
      )}
    </div>
  );
}