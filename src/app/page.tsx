import Link from "next/link";
import { encodeSegment, getAllPosts, getCategories, getTags } from "@/lib/content";
import { getResolvedSettings } from "@/lib/settings";
import { PostCard } from "@/components/post-card";
import { Banner } from "@/components/banner";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getResolvedSettings();
  const [recent, categories, tags] = await Promise.all([
    getAllPosts(),
    getCategories(),
    getTags(),
  ]);
  const recentPosts = recent.slice(0, 6);
  const topCategories = categories.slice(0, 8);
  const topTags = tags.slice(0, 12);

  return (
    <div>
      <Banner
        banner={settings.banner}
        defaultTitle={settings.name}
        defaultSubtitle={settings.bio}
      />

      <section className="container-blog pb-10 pt-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">最新内容</h2>
          <Link
            href="/archive"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            归档 →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {recentPosts.map((post) => (
            <PostCard key={`${post.type}-${post.slug}`} post={post} />
          ))}
        </div>
      </section>

      {topCategories.length > 0 && (
        <section className="container-blog pb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">分类</h2>
            <Link
              href="/labels"
              className="text-sm text-muted-foreground hover:text-primary"
            >
              全部 →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {topCategories.map((c) => (
              <Link
                key={c.name}
                href={`/category/${encodeSegment(c.name)}`}
                className="rounded-full border border-card-border bg-card px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary"
              >
                {c.name}
                <span className="ml-1 text-xs text-muted-foreground">
                  {c.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {topTags.length > 0 && (
        <section className="container-blog pb-16">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">标签</h2>
            <Link
              href="/labels"
              className="text-sm text-muted-foreground hover:text-primary"
            >
              全部 →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {topTags.map((t) => (
              <Link
                key={t.name}
                href={`/tags/${encodeSegment(t.name)}`}
                className="text-sm text-muted-foreground transition-colors hover:text-primary"
              >
                #{t.name}
                <span className="ml-1 text-xs">{t.count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
