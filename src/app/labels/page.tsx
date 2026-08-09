import type { Metadata } from "next";
import Link from "next/link";
import { encodeSegment, getCategories, getTags } from "@/lib/content";

export const metadata: Metadata = { title: "标签 · 分类" };

export const dynamic = "force-dynamic";

export default async function LabelsPage() {
  const categories = await getCategories();
  const tags = await getTags();

  return (
    <div className="container-blog py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">标签 · 分类</h1>
        <p className="mt-2 text-muted-foreground">
          按主题与标签浏览全部内容，共 {categories.length} 个分类、
          {tags.length} 个标签。
        </p>
      </header>

      {categories.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-semibold">分类</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.name}
                href={`/category/${encodeSegment(c.name)}`}
                className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                {c.name}
                <span className="ml-1.5 text-muted-foreground">{c.count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {tags.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold">标签</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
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

      {categories.length === 0 && tags.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          还没有分类或标签。
        </p>
      )}
    </div>
  );
}
