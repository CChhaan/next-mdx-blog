export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { encodeSegment, getPosts } from "@/lib/content";
import type { Post } from "@/lib/types";
import { PostCard } from "@/components/post-card";
import { getResolvedSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "笔记",
};

export default async function NotesPage() {
  const { sections } = await getResolvedSettings();
  const posts = await getPosts("notes");

  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    const key = post.frontmatter.category ?? "未分类";
    const list = groups.get(key) ?? [];
    list.push(post);
    groups.set(key, list);
  }

  const topics = [...groups.entries()]
    .map(([name, list]) => ({
      name,
      posts: list,
      latest: list[0].frontmatter.date,
    }))
    .sort((a, b) => b.latest.localeCompare(a.latest));

  return (
    <div className="container-blog py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {sections.notes.title}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {sections.notes.subtitle}
        </p>
      </header>

      {topics.length > 0 ? (
        <div className="space-y-12">
          {topics.map((topic) => (
            <section key={topic.name}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  {topic.name}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {topic.posts.length} 篇
                  </span>
                </h2>
                {topic.posts.length > 4 && topic.name !== "未分类" && (
                  <Link
                    href={`/category/${encodeSegment(topic.name)}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    查看更多 {topic.posts.length} 篇 →
                  </Link>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {topic.posts.slice(0, 4).map((post) => (
                  <PostCard key={`${post.type}-${post.slug}`} post={post} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          还没有内容，去后台管理（右上角齿轮）添加一篇笔记吧。
        </p>
      )}
    </div>
  );
}
