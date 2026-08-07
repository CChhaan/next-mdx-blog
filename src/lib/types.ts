/**
 * 类型与纯工具函数（客户端/服务端共用，不含 fs / server-only）
 */

export type ContentType = "notes" | "summaries" | "works" | "statuses";

/** 每篇文章的 YAML frontmatter 约定，见需求文档 §6 */
export type PostFrontmatter = {
  title: string;
  date: string;
  category?: string;
  tags?: string[];
  summary?: string;
  cover?: string;
  draft?: boolean;
};

export type Post = {
  /** 文章文件名（不含扩展名），用作路由 slug */
  slug: string;
  /** 内容类型 */
  type: ContentType;
  frontmatter: PostFrontmatter;
  /** 剥除 frontmatter 后的 MDX 正文（用于渲染） */
  content: string;
  /** MDX 原始内容（含 frontmatter，供未来 AI/RAG 检索使用） */
  raw: string;
};

/**
 * 格式化日期：2026-08-06 -> 2026年8月6日
 * 支持 YYYY-MM-DD / YYYY-MM / YYYY 三种输入。
 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  let result = `${Number(year)}年`;
  if (month) result += `${Number(month)}月`;
  if (day) result += `${Number(day)}日`;
  return result;
}

/** slug 与 分类/标签名的 URL 编码解码（中文名安全） */
export const encodeSegment = encodeURIComponent;
export const decodeSegment = decodeURIComponent;
