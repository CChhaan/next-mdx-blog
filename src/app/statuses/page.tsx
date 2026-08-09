export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { encodeSegment, formatDate, getPosts } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { postHref } from "@/components/post-card";
import { getResolvedSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "说说",
};

export default async function StatusesPage() {
  const { sections } = await getResolvedSettings();
  const posts = await getPosts("statuses");

  return (
    <div className="container-blog max-w-[var(--container-narrow)] py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {sections.statuses.title}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {sections.statuses.subtitle}
        </p>
      </header>

      {posts.length > 0 ? (
        <ol className="space-y-6">
          {posts.map((post) => (
            <li key={post.slug}>
              <article className="rounded-lg border border-border bg-card p-5">
                <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <time className="text-sm font-medium text-muted-foreground">
                    {formatDate(post.frontmatter.date)}
                  </time>
                  {(post.frontmatter.tags ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(post.frontmatter.tags ?? []).map((tag) => (
                        <Badge key={tag} variant="muted">
                          <Link href={`/tags/${encodeSegment(tag)}`}>#{tag}</Link>
                        </Badge>
                      ))}
                    </div>
                  )}
                </header>
                <div className="mdx-content text-[15px] leading-relaxed">
                  <MDXRemote
                    source={post.content}
                    options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
                  />
                </div>
                <footer className="mt-4 flex justify-end border-t border-border pt-3">
                  <Link
                    href={postHref(post)}
                    className="text-sm text-primary hover:underline"
                  >
                    查看详情 →
                  </Link>
                </footer>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          还没有内容，去后台管理（右上角齿轮）添加一条说说吧。
        </p>
      )}
    </div>
  );
}