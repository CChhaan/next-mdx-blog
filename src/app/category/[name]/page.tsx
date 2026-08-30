export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { decodeSegment, getCategories, getPostsByCategory, getTags } from "@/lib/content";
import { PostCard } from "@/components/post-card";
import { FilterSidebar } from "@/components/filter-sidebar";

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: `分类：${decodeSegment(name)}` };
}

export default async function CategoryPage({ params }: Props) {
  const { name } = await params;
  const decoded = decodeSegment(name);
  const [posts, categories, tags] = await Promise.all([
    getPostsByCategory(decoded),
    getCategories(),
    getTags(),
  ]);
  if (posts.length === 0) notFound();

  return (
    <div className="container-blog py-10">
      <div className="lg:grid lg:grid-cols-[minmax(0,200px)_minmax(0,1fr)] lg:gap-10">
        <FilterSidebar
          categories={categories.map((c) => ({ name: c.name, count: c.count }))}
          tags={tags.map((t) => ({ name: t.name, count: t.count }))}
          activeCategory={decoded}
        />

        <div className="min-w-0">
          <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">{decoded}</h1>
            <p className="mt-2 text-muted-foreground">共 {posts.length} 篇</p>
          </header>
          <div className="grid gap-4 sm:grid-cols-2">
            {posts.map((post) => (
              <PostCard key={`${post.type}-${post.slug}`} post={post} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
