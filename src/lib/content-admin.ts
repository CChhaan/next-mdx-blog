import "server-only";
import fs from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import {
  CONTENT_TYPES,
  type ContentType,
  type PostFrontmatter,
} from "@/lib/content";

/**
 * 内容 CRUD（写入 content/<type>/<slug>.mdx）
 * =====================================================
 * 仅本地 / Node 运行时可用（Vercel Serverless 只读文件系统，见 README）。
 * slug 只允许小写字母、数字、连字符，防目录穿越。
 */

const CONTENT_DIR = path.join(process.cwd(), "content");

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

function filePathFor(type: ContentType, slug: string): string {
  return path.join(CONTENT_DIR, type, `${slug}.mdx`);
}

/** 把 frontmatter + 正文序列化为 .mdx 文件内容 */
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
export function writePost(
  type: ContentType,
  slug: string,
  frontmatter: PostFrontmatter,
  content: string
): void {
  const dir = path.join(CONTENT_DIR, type);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const raw = serializePost(frontmatter, content);
  fs.writeFileSync(filePathFor(type, slug), raw, "utf-8");
}

/** 删除一篇文章 */
export function deletePost(type: ContentType, slug: string): boolean {
  const fullPath = filePathFor(type, slug);
  if (!fs.existsSync(fullPath)) return false;
  fs.unlinkSync(fullPath);
  return true;
}

/** 内容文件是否存在 */
export function postExists(type: ContentType, slug: string): boolean {
  return fs.existsSync(filePathFor(type, slug));
}
