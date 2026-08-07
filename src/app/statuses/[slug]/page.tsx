export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { decodeSegment, getPost, getPosts } from "@/lib/content";
import { PostDetail } from "@/components/post-detail";

export function generateStaticParams() {
  return getPosts("statuses").map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost("statuses", decodeSegment(slug));
  return post ? { title: post.frontmatter.title } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const post = getPost("statuses", decodeSegment(slug));
  if (!post) notFound();
  return <PostDetail post={post} />;
}