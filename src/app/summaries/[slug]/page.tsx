export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { decodeSegment, getPost, getPosts } from "@/lib/content";
import { PostDetail } from "@/components/post-detail";

export async function generateStaticParams() {
  return getPosts("summaries").map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost("summaries", decodeSegment(slug));
  return post ? { title: post.frontmatter.title } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const post = getPost("summaries", decodeSegment(slug));
  if (!post) notFound();
  return <PostDetail post={post} />;
}