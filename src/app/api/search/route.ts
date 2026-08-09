import { NextResponse } from "next/server";
import { getAllPosts, encodeSegment } from "@/lib/content";
import { searchPosts } from "@/lib/search";

export const dynamic = "force-dynamic";

export interface SearchResult {
  type: string;
  slug: string;
  title: string;
  date: string;
  summary: string;
  href: string;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const hits = searchPosts(await getAllPosts(), q).slice(0, 10);
  const results: SearchResult[] = hits.map((post) => ({
    type: post.type,
    slug: post.slug,
    title: post.frontmatter.title,
    date: post.frontmatter.date,
    summary: post.frontmatter.summary ?? "",
    href:
      post.type === "statuses"
        ? "/statuses"
        : `/${post.type}/${encodeSegment(post.slug)}`,
  }));

  return NextResponse.json({ results, q });
}