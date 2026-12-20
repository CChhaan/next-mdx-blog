import "server-only";
import { createHash } from "node:crypto";
import { getDb, ensureSchema } from "@/lib/db";

export type PointType = "definition" | "mechanism" | "contrast" | "application";

export type KnowledgePoint = {
  slug: string;
  idx: number;
  content: string;
  type: PointType;
  section: string;
};

export type SplitStatus = {
  slug: string;
  title: string;
  category: string | null;
  sourceHash: string | null;
  pointCount: number;
  splitAt: string | null;
  currentHash: string;
  needsResplit: boolean;
};

/** 用正文内容算指纹，用于判断笔记是否变过 */
export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

export async function getSplitMeta(slug: string) {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT source_hash, point_count, split_at FROM note_point_meta WHERE slug = ?",
    args: [slug],
  });
  const row = rs.rows[0];
  if (!row) return null;
  return {
    sourceHash: String(row.source_hash),
    pointCount: Number(row.point_count),
    splitAt: String(row.split_at),
  };
}

/** 列出全部笔记及其拆分状态（含是否需要重拆） */
export async function listSplitStatus(): Promise<SplitStatus[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: `SELECT p.slug, p.title, p.category, p.content,
                 m.source_hash, m.point_count, m.split_at
          FROM posts p LEFT JOIN note_point_meta m ON m.slug = p.slug
          WHERE p.type = 'notes' AND p.draft = 0
          ORDER BY p.date DESC`,
  });
  return rs.rows.map((r) => {
    const currentHash = hashContent(String(r.content));
    const sourceHash = r.source_hash == null ? null : String(r.source_hash);
    return {
      slug: String(r.slug),
      title: String(r.title),
      category: r.category == null ? null : String(r.category),
      sourceHash,
      pointCount: Number(r.point_count ?? 0),
      splitAt: r.split_at == null ? null : String(r.split_at),
      currentHash,
      needsResplit: sourceHash === null || sourceHash !== currentHash,
    };
  });
}

/** 读取全部笔记的考点（出题用） */
export async function getAllPoints(): Promise<KnowledgePoint[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT slug, idx, content, type, section FROM note_points ORDER BY slug, idx",
  });
  return rs.rows.map((r) => ({
    slug: String(r.slug),
    idx: Number(r.idx),
    content: String(r.content),
    type: String(r.type) as PointType,
    section: r.section == null ? "" : String(r.section),
  }));
}

/** 读取某篇笔记的全部考点 */
export async function getPoints(slug: string): Promise<KnowledgePoint[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT slug, idx, content, type, section FROM note_points WHERE slug = ? ORDER BY idx",
    args: [slug],
  });
  return rs.rows.map((r) => ({
    slug: String(r.slug),
    idx: Number(r.idx),
    content: String(r.content),
    type: String(r.type) as PointType,
    section: r.section == null ? "" : String(r.section),
  }));
}

/** 覆盖式保存某篇笔记的考点，并更新状态 */
export async function savePoints(
  slug: string,
  points: { content: string; type: string; section: string }[],
  sourceHash: string
): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.execute({ sql: "DELETE FROM note_points WHERE slug = ?", args: [slug] });
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    await db.execute({
      sql: "INSERT INTO note_points (slug, idx, content, type, section) VALUES (?, ?, ?, ?, ?)",
      args: [slug, i, String(p.content), String(p.type), String(p.section ?? "")],
    });
  }
  await db.execute({
    sql: `INSERT INTO note_point_meta (slug, source_hash, point_count, split_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(slug) DO UPDATE SET
            source_hash = excluded.source_hash,
            point_count = excluded.point_count,
            split_at = datetime('now')`,
    args: [slug, sourceHash, points.length],
  });
}
