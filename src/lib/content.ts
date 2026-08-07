import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { ContentType, Post, PostFrontmatter } from "@/lib/types";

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

const CONTENT_DIR = path.join(process.cwd(), "content");

function typeDir(type: ContentType): string {
  return path.join(CONTENT_DIR, type);
}

function isMdxFile(name: string): boolean {
  return name.endsWith(".mdx") || name.endsWith(".md");
}

/** 读取某一类型下的所有文章（不含内容 body，含 raw） */
export function getPosts(type: ContentType): Post[] {
  const dir = typeDir(type);
  if (!fs.existsSync(dir)) return [];

  const posts = fs
    .readdirSync(dir)
    .filter(isMdxFile)
    .map((file) => {
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, "utf-8");
      const { data, content } = matter(raw);
      const frontmatter = normalizeFrontmatter(data);
      return {
        slug: path.basename(file, path.extname(file)),
        type,
        frontmatter,
        content,
        raw,
      } satisfies Post;
    })
    .filter((post) => !post.frontmatter.draft)
    .sort((a, b) => b.frontmatter.date.localeCompare(a.frontmatter.date));

  return posts;
}

/** 读取某类型的单篇文章 */
export function getPost(type: ContentType, slug: string): Post | undefined {
  const dir = typeDir(type);
  const mdxPath = path.join(dir, `${slug}.mdx`);
  const mdPath = path.join(dir, `${slug}.md`);
  const fullPath = fs.existsSync(mdxPath) ? mdxPath : mdPath;
  if (!fs.existsSync(fullPath)) return undefined;

  const raw = fs.readFileSync(fullPath, "utf-8");
  const { data, content } = matter(raw);
  return {
    slug,
    type,
    frontmatter: normalizeFrontmatter(data),
    content,
    raw,
  };
}

/** 聚合所有类型（首页/搜索/归档用） */
export function getAllPosts(): Post[] {
  return CONTENT_TYPES.flatMap((type) => getPosts(type)).sort((a, b) =>
    b.frontmatter.date.localeCompare(a.frontmatter.date)
  );
}

/** 所有分类：{ name, count, posts }[]（按文章数降序） */
export function getCategories(): {
  name: string;
  count: number;
  posts: Post[];
}[] {
  const map = new Map<string, Post[]>();
  for (const post of getAllPosts()) {
    if (!post.frontmatter.category) continue;
    const list = map.get(post.frontmatter.category) ?? [];
    list.push(post);
    map.set(post.frontmatter.category, list);
  }
  return [...map.entries()]
    .map(([name, posts]) => ({ name, count: posts.length, posts }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getPostsByCategory(name: string): Post[] {
  return getCategories().find((c) => c.name === name)?.posts ?? [];
}

/** 所有标签：{ name, count, posts }[]（按文章数降序） */
export function getTags(): { name: string; count: number; posts: Post[] }[] {
  const map = new Map<string, Post[]>();
  for (const post of getAllPosts()) {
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

export function getPostsByTag(name: string): Post[] {
  return getTags().find((t) => t.name === name)?.posts ?? [];
}

/** 归档：按 年-月 分组，倒序 */
export function getArchive(): { key: string; label: string; posts: Post[] }[] {
  const map = new Map<string, Post[]>();
  for (const post of getAllPosts()) {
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

function normalizeFrontmatter(data: Record<string, unknown>): PostFrontmatter {
  const tags = Array.isArray(data.tags)
    ? data.tags.map(String)
    : typeof data.tags === "string"
      ? [data.tags]
      : undefined;
  return {
    title: String(data.title ?? "无标题"),
    date: toDateString(data.date),
    category: data.category ? String(data.category) : undefined,
    tags,
    summary: data.summary ? String(data.summary) : undefined,
    cover: data.cover ? String(data.cover) : undefined,
    draft: Boolean(data.draft),
  };
}

/** frontmatter 的 date 可能被 YAML 解析成 Date 对象，统一转成 YYYY-MM-DD */
function toDateString(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value ?? "1970-01-01").slice(0, 10);
}