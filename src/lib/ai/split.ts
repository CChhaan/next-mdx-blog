import "server-only";
import { getPostRow } from "@/lib/db";
import { chatCompletion } from "@/lib/ai/client";
import { hasEmbedding, embed } from "@/lib/ai/embedding";
import { hashContent, getSplitMeta, savePoints } from "@/lib/points-db";

const SPLIT_SYSTEM = `你是一位教材编写专家。请把给定的学习笔记逐条拆分成"可直接用于出题的独立考点"。

要求：
1. 逐条拆分，不要写摘要。列举性内容（如"五项职责"）必须拆成五条，不能合并成一条。
2. 每条考点 50–100 字，写清楚这个考点本身，脱离上下文也能理解。
3. 每条标注类型：definition（定义/概念）、mechanism（机制/过程）、contrast（对比/区别）、application（应用/场景）。
4. 每条标注它所属的章节标题（取原文小标题，没有就留空）。
5. 不要遗漏原文中任何可考的知识点，宁可多拆几条。
6. 严格输出 JSON，不要 markdown 代码块，不要多余文字，格式：
{"points":[{"content":"考点内容","type":"definition|mechanism|contrast|application","section":"章节标题"}]}`;

export type SplitResult =
  | { ok: true; slug: string; count: number; skipped: boolean; reason?: string }
  | { ok: false; slug: string; error: string };

function parsePoints(raw: string): { content: string; type: string; section: string }[] {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) text = text.slice(start, end + 1);
  const obj = JSON.parse(text) as { points?: unknown };
  const arr = Array.isArray(obj.points) ? obj.points : [];
  return arr
    .filter((p): p is Record<string, unknown> => Boolean(p) && typeof (p as Record<string, unknown>).content === "string")
    .map((p) => ({
      content: String(p.content).trim(),
      type: ["definition", "mechanism", "contrast", "application"].includes(String(p.type))
        ? String(p.type)
        : "definition",
      section: String(p.section ?? "").trim(),
    }))
    .filter((p) => p.content.length > 0);
}

/** 拆分一篇笔记为考点库；force=false 时内容指纹未变则跳过 */
export async function splitNote(slug: string, force = false): Promise<SplitResult> {
  try {
    const post = await getPostRow("notes", slug);
    if (!post) return { ok: false, slug, error: "笔记不存在" };

    const hash = hashContent(post.content);
    const meta = await getSplitMeta(slug);
    if (!force && meta?.sourceHash === hash) {
      return { ok: true, slug, count: meta.pointCount, skipped: true, reason: "内容未变化" };
    }

    const raw = await chatCompletion(
      [
        { role: "system", content: SPLIT_SYSTEM },
        { role: "user", content: `笔记标题：${post.title}\n\n笔记正文：\n${post.content}` },
      ],
      { temperature: 0.3, maxTokens: 4096, responseFormat: "json_object" }
    );

    const points = parsePoints(raw);
    if (points.length === 0) return { ok: false, slug, error: "未拆出任何考点" };

    // 拆分时顺手把向量算好存库，出题时直接读取，避免每次全量向量化
    let vectors: number[][] | undefined;
    if (hasEmbedding()) {
      try {
        vectors = await embed(points.map((p) => p.content));
      } catch {
        vectors = undefined; // 向量服务不可用不影响拆分本身
      }
    }
    await savePoints(slug, points, hash, vectors);
    return { ok: true, slug, count: points.length, skipped: false };
  } catch (e) {
    return { ok: false, slug, error: e instanceof Error ? e.message : "拆分失败" };
  }
}
