import Link from "next/link";
import { encodeSegment, getAllPosts, getCategories, getTags } from "@/lib/content";
import { getResolvedSettings } from "@/lib/settings";
import { PostCard } from "@/components/post-card";
import { Banner } from "@/components/banner";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getResolvedSettings();
  const recent = getAllPosts().slice(0, 6);
  const categories = getCategories().slice(0, 8);
  const tags = getTags().slice(0, 12);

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
          {recent.map((post) => (
            <PostCard key={`${post.type}-${post.slug}`} post={post} />
          ))}
        </div>
      </section>

      {categories.length > 0 && (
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
            {categories.map((c) => (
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

      {tags.length > 0 && (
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
            {tags.map((t) => (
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
