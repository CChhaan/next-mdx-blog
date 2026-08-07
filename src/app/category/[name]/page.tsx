export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { decodeSegment, getCategories, getPostsByCategory } from "@/lib/content";
import { PostCard } from "@/components/post-card";

export async function generateStaticParams() {
  return getCategories().map((c) => ({ name: c.name }));
}

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: `分类：${decodeSegment(name)}` };
}

export default async function CategoryPage({ params }: Props) {
  const { name } = await params;
  const posts = getPostsByCategory(decodeSegment(name));
  if (posts.length === 0) notFound();

  return (
    <div className="container-blog py-10">
      <header className="mb-8">
        <p className="text-sm text-muted-foreground">
          <Link href="/categories" className="hover:text-primary">
            全部分类
          </Link>
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {decodeSegment(name)}
        </h1>
        <p className="mt-2 text-muted-foreground">共 {posts.length} 篇</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {posts.map((post) => (
          <PostCard key={`${post.type}-${post.slug}`} post={post} />
        ))}
      </div>
    </div>
  );
}