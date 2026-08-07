export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { decodeSegment, getPostsByTag, getTags } from "@/lib/content";
import { PostCard } from "@/components/post-card";

export async function generateStaticParams() {
  return getTags().map((t) => ({ name: t.name }));
}

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: `标签：${decodeSegment(name)}` };
}

export default async function TagPage({ params }: Props) {
  const { name } = await params;
  const posts = getPostsByTag(decodeSegment(name));
  if (posts.length === 0) notFound();

  return (
    <div className="container-blog py-10">
      <header className="mb-8">
        <p className="text-sm text-muted-foreground">
          <Link href="/tags" className="hover:text-primary">
            全部标签
          </Link>
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          #{decodeSegment(name)}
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