import type { Post } from "@/lib/content";

/**
 * 本地全文检索（服务端调用）
 * =====================================================
 * 匹配标题 / 摘要 / 正文 / 分类 / 标签。返回按相关度降序的结果。
 * 后续若要接入数据库或向量检索，替换本函数即可，页面无需改动。
 */

export function searchPosts(posts: Post[], query: string): Post[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const scored = posts
    .map((post) => {
      const { title, summary, category, tags } = post.frontmatter;
      const fields = {
        title: title.toLowerCase(),
        summary: (summary ?? "").toLowerCase(),
        body: post.content.toLowerCase(),
        category: (category ?? "").toLowerCase(),
        tags: (tags ?? []).join(" ").toLowerCase(),
      };

      const hit = (field: string) => (field.includes(q) ? 1 : 0);
      const score =
        hit(fields.title) * 5 +
        hit(fields.summary) * 2 +
        hit(fields.category) * 2 +
        hit(fields.tags) * 1.5 +
        hit(fields.body);
      return { post, score };
    })
    .filter((item) => item.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.post);
}
