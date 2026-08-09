import "server-only";
import { stringify } from "yaml";
import {
  CONTENT_TYPES,
  type ContentType,
  type PostFrontmatter,
} from "@/lib/content";
import {
  deletePostRow,
  getPostRow,
  upsertPost,
} from "@/lib/db";

/**
 * 内容 CRUD（写入 Turso / libsql 数据库）
 * =====================================================
 * Vercel Serverless 可写：内容存远程数据库，不依赖本地文件系统。
 * slug 只允许小写字母、数字、连字符，防注入/目录穿越。
 */

export function assertValidType(type: string): ContentType {
  if (!CONTENT_TYPES.includes(type as ContentType)) {
    throw new Error(`非法内容类型：${type}`);
  }
  return type as ContentType;
}

export function sanitizeSlug(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean)) {
    throw new Error(
      "slug 仅允许小写字母、数字与连字符（如 my-first-post）"
    );
  }
  return clean;
}

/** 把 frontmatter + 正文序列化为 .mdx 内容（存入 raw，供未来 AI/RAG） */
export function serializePost(frontmatter: PostFrontmatter, content: string): string {
  const fm: Record<string, unknown> = { ...frontmatter };
  for (const key of ["category", "summary", "cover"]) {
    const v = fm[key];
    if (v === undefined || v === "" || v === null) delete fm[key];
  }
  if (!Array.isArray(fm.tags) || fm.tags.length === 0) delete fm.tags;

  const yaml = stringify(fm, { lineWidth: 0 });
  return `---\n${yaml}---\n\n${content.trim()}\n`;
}

/** 新增或覆盖一篇文章 */
export async function writePost(
  type: ContentType,
  slug: string,
  frontmatter: PostFrontmatter,
  content: string
): Promise<void> {
  await upsertPost(type, slug, {
    title: frontmatter.title,
    date: frontmatter.date,
    category: frontmatter.category,
    tags: frontmatter.tags,
    summary: frontmatter.summary,
    cover: frontmatter.cover,
    draft: Boolean(frontmatter.draft),
    content,
    raw: serializePost(frontmatter, content),
  });
}

/** 删除一篇文章 */
export async function deletePost(type: ContentType, slug: string): Promise<boolean> {
  return deletePostRow(type, slug);
}

/** 内容是否存在 */
export async function postExists(type: ContentType, slug: string): Promise<boolean> {
  return (await getPostRow(type, slug)) !== undefined;
}
