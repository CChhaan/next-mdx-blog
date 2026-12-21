/**
 * 把本地 blog.db 里的考点库导出到 Turso 云端
 * =====================================================
 * 用法（会自动读 .env.local 的 DATABASE_URL，或用外部注入的环境变量）：
 *   node scripts/seed-points.mjs
 *
 * 普通 npm run db:seed 只同步文章/设置/图片，不同步考点；
 * 本脚本专门同步 note_points / note_point_meta 两张表。
 */
import { createClient } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

// 兼容：未注入环境变量时，从 .env.local 读取
if (!process.env.DATABASE_URL && fs.existsSync(path.join(ROOT, ".env.local"))) {
  for (const line of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
}

const REMOTE_URL = process.env.DATABASE_URL;
if (!REMOTE_URL) {
  console.error("缺少 DATABASE_URL，无法导出到云端");
  process.exit(1);
}

const local = createClient({ url: `file:${path.join(ROOT, "blog.db")}` });
const remote = createClient({
  url: REMOTE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

await remote.executeMultiple(`
  CREATE TABLE IF NOT EXISTS note_points (
    slug TEXT NOT NULL, idx INTEGER NOT NULL, content TEXT NOT NULL,
    type TEXT NOT NULL, section TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (slug, idx)
  );
  CREATE TABLE IF NOT EXISTS note_point_meta (
    slug TEXT PRIMARY KEY, source_hash TEXT NOT NULL,
    point_count INTEGER NOT NULL DEFAULT 0,
    split_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// 兼容旧表：补上向量与统计列
const colsRs = await remote.execute("PRAGMA table_info(note_points)");
const cols = new Set(colsRs.rows.map((r) => String(r.name)));
if (!cols.has("point_id")) await remote.execute("ALTER TABLE note_points ADD COLUMN point_id TEXT");
if (!cols.has("embedding")) await remote.execute("ALTER TABLE note_points ADD COLUMN embedding TEXT");
if (!cols.has("asked_count")) await remote.execute("ALTER TABLE note_points ADD COLUMN asked_count INTEGER DEFAULT 0");
if (!cols.has("wrong_count")) await remote.execute("ALTER TABLE note_points ADD COLUMN wrong_count INTEGER DEFAULT 0");

const pts = await local.execute("SELECT slug, idx, point_id, content, type, section, embedding, asked_count, wrong_count FROM note_points");
const metas = await local.execute("SELECT slug, source_hash, point_count, split_at FROM note_point_meta");

await remote.execute("DELETE FROM note_points");
await remote.execute("DELETE FROM note_point_meta");

for (const r of pts.rows) {
  await remote.execute({
    sql: `INSERT INTO note_points
          (slug, idx, point_id, content, type, section, embedding, asked_count, wrong_count, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      r.slug,
      r.idx,
      r.point_id ?? `${r.slug}#${r.idx}`,
      r.content,
      r.type,
      r.section,
      r.embedding ?? null,
      r.asked_count ?? 0,
      r.wrong_count ?? 0,
      r.created_at ?? new Date().toISOString(),
    ],
  });
}
for (const r of metas.rows) {
  await remote.execute({
    sql: "INSERT INTO note_point_meta (slug, source_hash, point_count, split_at) VALUES (?, ?, ?, ?)",
    args: [r.slug, r.source_hash, r.point_count, r.split_at],
  });
}

console.log(`考点已同步到云端：${pts.rows.length} 条考点，${metas.rows.length} 篇笔记`);
process.exit(0);
