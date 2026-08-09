import "server-only";
import type { ContentType, Post, PostFrontmatter } from "@/lib/types";
import { getPostRow, listAllPosts, listPosts } from "@/lib/db";

// 纯工具 / 类型与客户端共用，避免 server-only 泄露进 Client Bundle
export {
  formatDate,
  encodeSegment,
  decodeSegment,
  type ContentType,
  type Post,
  type PostFrontmatter,
} from "@/lib/types";

export const CONTENT_TYPES = ["notes", "summaries", "works", "statuses"] as const;

function rowToPost(row: {
  slug: string;
  type: string;
  title: string;
  date: string;
  category: string | null;
  tags: string | null;
  summary: string | null;
  cover: string | null;
  draft: number;
  content: string;
  raw: string;
}): Post {
  let tags: string[] | undefined;
  try {
    if (row.tags) tags = JSON.parse(row.tags) as string[];
  } catch {
    tags = undefined;
  }
  const frontmatter: PostFrontmatter = {
    title: row.title,
    date: row.date,
    category: row.category ?? undefined,
    tags,
    summary: row.summary ?? undefined,
    cover: row.cover ?? undefined,
    draft: Boolean(row.draft),
  };
  return {
    slug: row.slug,
    type: row.type as ContentType,
    frontmatter,
    content: row.content,
    raw: row.raw,
  };
}

/** 读取某一类型下的所有文章（不含草稿） */
export async function getPosts(type: ContentType): Promise<Post[]> {
  const rows = await listPosts(type);
  return rows.map(rowToPost);
}

/** 读取某类型的单篇文章 */
export async function getPost(type: ContentType, slug: string): Promise<Post | undefined> {
  const row = await getPostRow(type, slug);
  return row ? rowToPost(row) : undefined;
}

/** 聚合所有类型（首页/搜索/归档用） */
export async function getAllPosts(): Promise<Post[]> {
  const rows = await listAllPosts();
  return rows.map(rowToPost);
}

/** 所有分类：{ name, count, posts }[]（按文章数降序） */
export async function getCategories(): Promise<
  { name: string; count: number; posts: Post[] }[]
> {
  const map = new Map<string, Post[]>();
  for (const post of await getAllPosts()) {
    if (!post.frontmatter.category) continue;
    const list = map.get(post.frontmatter.category) ?? [];
    list.push(post);
    map.set(post.frontmatter.category, list);
  }
  return [...map.entries()]
    .map(([name, posts]) => ({ name, count: posts.length, posts }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export async function getPostsByCategory(name: string): Promise<Post[]> {
  return (await getCategories()).find((c) => c.name === name)?.posts ?? [];
}

/** 所有标签：{ name, count, posts }[]（按文章数降序） */
export async function getTags(): Promise<{ name: string; count: number; posts: Post[] }[]> {
  const map = new Map<string, Post[]>();
  for (const post of await getAllPosts()) {
    for (const tag of post.frontmatter.tags ?? []) {
      const list = map.get(tag) ?? [];
      list.push(post);
      map.set(tag, list);
    }
  }
  return [...map.entries()]
    .map(([name, posts]) => ({ name, count: posts.length, posts }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export async function getPostsByTag(name: string): Promise<Post[]> {
  return (await getTags()).find((t) => t.name === name)?.posts ?? [];
}

/** 归档：按 年-月 分组，倒序 */
export async function getArchive(): Promise<{ key: string; label: string; posts: Post[] }[]> {
  const map = new Map<string, Post[]>();
  for (const post of await getAllPosts()) {
    const key = post.frontmatter.date.slice(0, 7);
    const list = map.get(key) ?? [];
    list.push(post);
    map.set(key, list);
  }
  return [...map.entries()]
    .map(([key, posts]) => ({
      key,
      label: `${Number(key.slice(0, 4))}年${Number(key.slice(5, 7))}月`,
      posts,
    }))
    .sort((a, b) => b.key.localeCompare(a.key));
}
