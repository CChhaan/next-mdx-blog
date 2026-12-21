import "server-only";
import { createClient, type Client } from "@libsql/client";

/**
 * Turso / libsql 数据层（内容 + 设置 + Banner 文件的唯一数据源）
 * =====================================================
 * 本地开发：DATABASE_URL 留空时用 file:blog.db（本地 SQLite 文件，零配置）。
 * 生产（Vercel）：DATABASE_URL=libsql://xxx.turso.io + DATABASE_AUTH_TOKEN。
 * 所有函数均为异步；调用方页面已是 force-dynamic，请求期查询即可。
 */

let client: Client | null = null;

export function getDb(): Client {
  if (!client) {
    client = createClient({
      url: process.env.DATABASE_URL ?? "file:blog.db",
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
  }
  return client;
}

let schemaReady: Promise<void> | null = null;

/** 给已有的 note_points 表补列（旧库迁移，幂等） */
async function migratePointsSchema(): Promise<void> {
  const db = getDb();
  const rs = await db.execute("PRAGMA table_info(note_points)");
  const cols = new Set(rs.rows.map((r) => String(r.name)));
  if (!cols.has("point_id")) await db.execute("ALTER TABLE note_points ADD COLUMN point_id TEXT");
  if (!cols.has("embedding")) await db.execute("ALTER TABLE note_points ADD COLUMN embedding TEXT");
  if (!cols.has("asked_count")) await db.execute("ALTER TABLE note_points ADD COLUMN asked_count INTEGER DEFAULT 0");
  if (!cols.has("wrong_count")) await db.execute("ALTER TABLE note_points ADD COLUMN wrong_count INTEGER DEFAULT 0");
  await db.execute("UPDATE note_points SET point_id = slug || '#' || idx WHERE point_id IS NULL OR point_id = ''");
}

/** 建表（幂等，进程内只执行一次） */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = getDb()
      .executeMultiple(
        `
        CREATE TABLE IF NOT EXISTS posts (
          type        TEXT NOT NULL,
          slug        TEXT NOT NULL,
          title       TEXT NOT NULL,
          date        TEXT NOT NULL,
          category    TEXT,
          tags        TEXT,
          summary     TEXT,
          cover       TEXT,
          draft       INTEGER NOT NULL DEFAULT 0,
          content     TEXT NOT NULL,
          raw         TEXT NOT NULL,
          updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (type, slug)
        );

        CREATE TABLE IF NOT EXISTS settings (
          id   INTEGER PRIMARY KEY CHECK (id = 1),
          data TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS files (
          key  TEXT PRIMARY KEY,
          mime TEXT NOT NULL,
          data BLOB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS practice_records (
          id             TEXT PRIMARY KEY,
          date           TEXT NOT NULL,
          note_slugs     TEXT NOT NULL,
          question_count INTEGER NOT NULL,
          correct_count  INTEGER NOT NULL DEFAULT 0,
          status         TEXT NOT NULL DEFAULT 'pending',
          quiz_json      TEXT NOT NULL,
          created_at     TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS practice_answers (
          id             INTEGER PRIMARY KEY AUTOINCREMENT,
          record_id      TEXT NOT NULL,
          question_index INTEGER NOT NULL,
          note_slug      TEXT NOT NULL,
          question       TEXT NOT NULL,
          question_type  TEXT NOT NULL,
          options        TEXT,
          user_answer    TEXT,
          correct_answer TEXT NOT NULL,
          is_correct     INTEGER,
          explanation    TEXT,
          FOREIGN KEY (record_id) REFERENCES practice_records(id)
        );

        CREATE TABLE IF NOT EXISTS note_points (
          slug       TEXT NOT NULL,
          idx        INTEGER NOT NULL,
          content    TEXT NOT NULL,
          type       TEXT NOT NULL,
          section    TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (slug, idx)
        );

        CREATE TABLE IF NOT EXISTS note_point_meta (
          slug        TEXT PRIMARY KEY,
          source_hash TEXT NOT NULL,
          point_count INTEGER NOT NULL DEFAULT 0,
          split_at    TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS practice_options (
          record_id    TEXT PRIMARY KEY,
          options_json TEXT NOT NULL
        );
        `
      )
      .then(() => migratePointsSchema());
  }
  return schemaReady;
}

// ---------- 内容 posts ----------

export type PostRow = {
  type: string;
  slug: string;
  title: string;
  date: string;
  category: string | null;
  tags: string | null;
  summary: string | null;
  cover: string | null;
  draft: number;
  content: string;
  raw: string;
};

function mapRow(r: Record<string, unknown>): PostRow {
  return {
    type: String(r.type),
    slug: String(r.slug),
    title: String(r.title),
    date: String(r.date),
    category: r.category == null ? null : String(r.category),
    tags: r.tags == null ? null : String(r.tags),
    summary: r.summary == null ? null : String(r.summary),
    cover: r.cover == null ? null : String(r.cover),
    draft: Number(r.draft),
    content: String(r.content),
    raw: String(r.raw),
  };
}

export async function listPosts(type: string): Promise<PostRow[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM posts WHERE type = ? AND draft = 0 ORDER BY date DESC",
    args: [type],
  });
  return rs.rows.map((r) => mapRow(r as Record<string, unknown>));
}

export async function listAllPosts(): Promise<PostRow[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM posts WHERE draft = 0 ORDER BY date DESC",
  });
  return rs.rows.map((r) => mapRow(r as Record<string, unknown>));
}

export async function listAllPostsIncludingDrafts(type: string): Promise<PostRow[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM posts WHERE type = ? ORDER BY date DESC",
    args: [type],
  });
  return rs.rows.map((r) => mapRow(r as Record<string, unknown>));
}

export async function getPostRow(type: string, slug: string): Promise<PostRow | undefined> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM posts WHERE type = ? AND slug = ? LIMIT 1",
    args: [type, slug],
  });
  const row = rs.rows[0];
  return row ? mapRow(row as Record<string, unknown>) : undefined;
}

export async function upsertPost(
  type: string,
  slug: string,
  fields: {
    title: string;
    date: string;
    category?: string;
    tags?: string[];
    summary?: string;
    cover?: string;
    draft: boolean;
    content: string;
    raw: string;
  }
): Promise<void> {
  await ensureSchema();
  await getDb().execute({
    sql: `
      INSERT INTO posts (type, slug, title, date, category, tags, summary, cover, draft, content, raw, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(type, slug) DO UPDATE SET
        title = excluded.title,
        date = excluded.date,
        category = excluded.category,
        tags = excluded.tags,
        summary = excluded.summary,
        cover = excluded.cover,
        draft = excluded.draft,
        content = excluded.content,
        raw = excluded.raw,
        updated_at = datetime('now')
    `,
    args: [
      type,
      slug,
      fields.title,
      fields.date,
      fields.category ?? null,
      fields.tags && fields.tags.length > 0 ? JSON.stringify(fields.tags) : null,
      fields.summary ?? null,
      fields.cover ?? null,
      fields.draft ? 1 : 0,
      fields.content,
      fields.raw,
    ],
  });
}

export async function deletePostRow(type: string, slug: string): Promise<boolean> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "DELETE FROM posts WHERE type = ? AND slug = ?",
    args: [type, slug],
  });
  return Number(rs.rowsAffected) > 0;
}

// ---------- 设置 settings ----------

export async function getSettingsData(): Promise<string | undefined> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT data FROM settings WHERE id = 1 LIMIT 1",
  });
  const row = rs.rows[0];
  return row ? String(row.data) : undefined;
}

export async function saveSettingsData(data: string): Promise<void> {
  await ensureSchema();
  await getDb().execute({
    sql: `
      INSERT INTO settings (id, data) VALUES (1, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `,
    args: [data],
  });
}

// ---------- 文件 files（Banner 等） ----------

export async function saveFile(key: string, mime: string, data: Uint8Array): Promise<void> {
  await ensureSchema();
  await getDb().execute({
    sql: `
      INSERT INTO files (key, mime, data) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data
    `,
    args: [key, mime, data as unknown as ArrayBuffer],
  });
}

export async function getFile(
  key: string
): Promise<{ mime: string; data: Uint8Array<ArrayBuffer> } | undefined> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT mime, data FROM files WHERE key = ? LIMIT 1",
    args: [key],
  });
  const row = rs.rows[0];
  if (!row) return undefined;
  return {
    mime: String(row.mime),
    data: new Uint8Array(row.data as unknown as ArrayBuffer),
  };
}
