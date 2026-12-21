import "server-only";
import { createHash } from "node:crypto";
import { getDb, ensureSchema } from "@/lib/db";

export type PointType = "definition" | "mechanism" | "contrast" | "application";

export type KnowledgePoint = {
  id: string;
  slug: string;
  idx: number;
  content: string;
  type: PointType;
  section: string;
  embedding: number[] | null;
  askedCount: number;
  wrongCount: number;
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

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

function mapPoint(r: Record<string, unknown>): KnowledgePoint {
  let embedding: number[] | null = null;
  if (r.embedding) {
    try {
      embedding = JSON.parse(String(r.embedding)) as number[];
    } catch {
      embedding = null;
    }
  }
  return {
    id: String(r.point_id ?? `${r.slug}#${r.idx}`),
    slug: String(r.slug),
    idx: Number(r.idx),
    content: String(r.content),
    type: String(r.type) as PointType,
    section: r.section == null ? "" : String(r.section),
    embedding,
    askedCount: Number(r.asked_count ?? 0),
    wrongCount: Number(r.wrong_count ?? 0),
  };
}

const POINT_COLS =
  "point_id, slug, idx, content, type, section, embedding, asked_count, wrong_count";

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

export async function getAllPoints(): Promise<KnowledgePoint[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: `SELECT ${POINT_COLS} FROM note_points ORDER BY slug, idx`,
  });
  return rs.rows.map((r) => mapPoint(r as Record<string, unknown>));
}

export async function getPoints(slug: string): Promise<KnowledgePoint[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: `SELECT ${POINT_COLS} FROM note_points WHERE slug = ? ORDER BY idx`,
    args: [slug],
  });
  return rs.rows.map((r) => mapPoint(r as Record<string, unknown>));
}

/** 按知识点 ID 批量读取（题目标注展示用） */
export async function getPointsByIds(ids: string[]): Promise<KnowledgePoint[]> {
  await ensureSchema();
  const out: KnowledgePoint[] = [];
  for (const id of ids) {
    const rs = await getDb().execute({
      sql: `SELECT ${POINT_COLS} FROM note_points WHERE point_id = ? LIMIT 1`,
      args: [id],
    });
    if (rs.rows[0]) out.push(mapPoint(rs.rows[0] as Record<string, unknown>));
  }
  return out;
}

/** 保存考点（可带预计算向量），重拆时按 idx 继承旧的考/错统计 */
export async function savePoints(
  slug: string,
  points: { content: string; type: string; section: string }[],
  sourceHash: string,
  embeddings?: number[][]
): Promise<void> {
  await ensureSchema();
  const db = getDb();
  const oldRs = await db.execute({
    sql: "SELECT idx, asked_count, wrong_count FROM note_points WHERE slug = ?",
    args: [slug],
  });
  const oldStats = new Map(
    oldRs.rows.map((r) => [
      Number(r.idx),
      { asked: Number(r.asked_count ?? 0), wrong: Number(r.wrong_count ?? 0) },
    ])
  );

  await db.execute({ sql: "DELETE FROM note_points WHERE slug = ?", args: [slug] });
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = oldStats.get(i) ?? { asked: 0, wrong: 0 };
    const embedding = embeddings?.[i] ? JSON.stringify(embeddings[i]) : null;
    await db.execute({
      sql: `INSERT INTO note_points
            (slug, idx, point_id, content, type, section, embedding, asked_count, wrong_count)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [slug, i, `${slug}#${i}`, p.content, p.type, p.section ?? "", embedding, prev.asked, prev.wrong],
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

/** 判卷后更新知识点的被考次数与错误次数 */
export async function updatePointStats(ids: string[], wrong: boolean): Promise<void> {
  await ensureSchema();
  const db = getDb();
  for (const id of ids) {
    await db.execute({
      sql: `UPDATE note_points
            SET asked_count = asked_count + 1, wrong_count = wrong_count + ?
            WHERE point_id = ?`,
      args: [wrong ? 1 : 0, id],
    });
  }
}
