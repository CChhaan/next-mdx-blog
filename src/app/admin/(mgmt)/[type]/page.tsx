import { notFound } from "next/navigation";
import Link from "next/link";
import { CONTENT_TYPES, getPosts, type ContentType } from "@/lib/content";
import { isAdmin } from "@/lib/admin";
import { DeleteButton } from "@/components/admin/delete-button";
import { postHref, TYPE_LABELS } from "@/components/post-card";

export async function generateStaticParams() {
  return CONTENT_TYPES.map((type) => ({ type }));
}

export default async function AdminTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  if (!(await isAdmin())) notFound();
  if (!CONTENT_TYPES.includes(type as ContentType)) notFound();

  const t = type as ContentType;
  const posts = getPosts(t);

  return (
    <div>
      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {TYPE_LABELS[t]}
            <span className="ml-2 text-base font-normal text-muted-foreground">
              {posts.length} 篇
            </span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            编辑、删除本地 <code>content/{t}</code> 下的 MDX 内容。
          </p>
        </div>
        <Link
          href={`/admin/edit?type=${t}`}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          + 新建
        </Link>
      </header>

      {posts.length > 0 ? (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {posts.map((post) => (
            <li
              key={post.slug}
              className="flex items-center justify-between gap-3 bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <Link
                  href={postHref(post)}
                  target="_blank"
                  className="block truncate text-sm font-medium hover:text-primary"
                >
                  {post.frontmatter.title}
                </Link>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {post.slug} · {post.frontmatter.date}
                  {post.frontmatter.draft ? " · 草稿" : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/admin/edit?type=${t}&slug=${encodeURIComponent(post.slug)}`}
                  className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted"
                >
                  编辑
                </Link>
                <DeleteButton type={t} slug={post.slug} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          暂无内容，点击右上角「新建」添加一篇。
        </p>
      )}
    </div>
  );
}