export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { getPosts } from "@/lib/content";
import { PostCard } from "@/components/post-card";
import { getResolvedSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "总结",
};

export default async function SummariesPage() {
  const { sections } = await getResolvedSettings();
  const posts = await getPosts("summaries");
  return (
    <div className="container-blog py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {sections.summaries.title}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {sections.summaries.subtitle}
        </p>
      </header>
      {posts.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          还没有内容，去后台管理（右上角齿轮）添加一篇总结吧。
        </p>
      )}
    </div>
  );
}