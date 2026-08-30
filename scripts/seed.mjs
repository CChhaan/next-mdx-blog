/**
 * 一键导入本地内容到数据库（内容 → Turso / libsql）
 * =====================================================
 * 用法：
 *   npm run db:seed            # 读 DATABASE_URL（无则用 file:blog.db）
 *
 * 导入内容：
 *   1. content/<type>/*.mdx    → posts 表（frontmatter 解析成列）
 *   2. config/site.settings.json → settings 表（banner 路径改写到 /api/files/…）
 *   3. public/banner/*         → files 表（Banner 图二进制）
 */
import { createClient } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const DATABASE_URL = process.env.DATABASE_URL ?? "file:blog.db";
const AUTH_TOKEN = process.env.DATABASE_AUTH_TOKEN;

const CONTENT_TYPES = ["notes", "summaries", "works", "statuses"];

const db = createClient({ url: DATABASE_URL, authToken: AUTH_TOKEN });

async function ensureSchema() {
  await db.executeMultiple(`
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
  `);
}

function toDateString(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "1970-01-01").slice(0, 10);
}

function parseTags(tags) {
  if (Array.isArray(tags)) return tags.map(String).filter(Boolean);
  if (typeof tags === "string" && tags.trim()) return [tags.trim()];
  return [];
}

async function importPosts() {
  let count = 0;
  for (const type of CONTENT_TYPES) {
    const dir = path.join(ROOT, "content", type);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!/\.(mdx|md)$/.test(file)) continue;
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, "utf-8");
      const { data, content } = matter(raw);
      const fm = {
        title: String(data.title ?? "无标题"),
        date: toDateString(data.date),
        category: data.category ? String(data.category) : undefined,
        tags: parseTags(data.tags),
        summary: data.summary ? String(data.summary) : undefined,
        cover: data.cover ? String(data.cover) : undefined,
        draft: Boolean(data.draft),
      };
      const slug = file.replace(/\.(mdx|md)$/, "");
      const tagsJson = fm.tags.length > 0 ? JSON.stringify(fm.tags) : null;
      await db.execute({
        sql: `
          INSERT INTO posts (type, slug, title, date, category, tags, summary, cover, draft, content, raw, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(type, slug) DO UPDATE SET
            title = excluded.title, date = excluded.date, category = excluded.category,
            tags = excluded.tags, summary = excluded.summary, cover = excluded.cover,
            draft = excluded.draft, content = excluded.content, raw = excluded.raw,
            updated_at = datetime('now')
        `,
        args: [
          type, slug, fm.title, fm.date,
          fm.category ?? null, tagsJson, fm.summary ?? null, fm.cover ?? null,
          fm.draft ? 1 : 0, content.trim(), raw.trim(),
        ],
      });
      count++;
      console.log(`  [posts] ${type}/${slug}`);
    }
  }
  return count;
}

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
};

async function importFiles() {
  const dir = path.join(ROOT, "public", "banner");
  if (!fs.existsSync(dir)) return [];
  const imported = [];
  for (const file of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;
    const mime = MIME_BY_EXT[path.extname(file).toLowerCase()];
    if (!mime) continue;
    const data = fs.readFileSync(fullPath);
    await db.execute({
      sql: `
        INSERT INTO files (key, mime, data) VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data
      `,
      args: [file, mime, new Uint8Array(data)],
    });
    imported.push(file);
    console.log(`  [files] banner/${file}`);
  }
  return imported;
}

async function importNoteAssets() {
  const dir = path.join(ROOT, "public", "notes-assets");
  if (!fs.existsSync(dir)) return [];
  const imported = [];
  for (const file of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;
    const mime = MIME_BY_EXT[path.extname(file).toLowerCase()];
    if (!mime) continue;
    const data = fs.readFileSync(fullPath);
    await db.execute({
      sql: `
        INSERT INTO files (key, mime, data) VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data
      `,
      args: [file, mime, new Uint8Array(data)],
    });
    imported.push(file);
    console.log(`  [files] notes-assets/${file}`);
  }
  return imported;
}

async function importSettings(bannerFiles) {
  const settingsPath = path.join(ROOT, "config", "site.settings.json");
  if (!fs.existsSync(settingsPath)) return;
  let settings;
  try {
    settings = JSON.parse(fs.readFileSync(settingsPath, "utf-8"));
  } catch (e) {
    console.error("  [settings] 解析失败，跳过：", e.message);
    return;
  }
  // 把本地 banner 路径改写到 /api/files/…（DB 提供）
  if (settings.banner?.image) {
    const key = settings.banner.image.replace(/^\/banner\//, "");
    if (bannerFiles.includes(key)) {
      settings.banner.image = `/api/files/${key}`;
    }
  }
  await db.execute({
    sql: `
      INSERT INTO settings (id, data) VALUES (1, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `,
    args: [JSON.stringify(settings)],
  });
  console.log("  [settings] config/site.settings.json");
}

async function main() {
  console.log(`\n导入内容 → ${DATABASE_URL}\n`);
  await ensureSchema();
  const posts = await importPosts();
  const bannerFiles = await importFiles();
  const noteAssets = await importNoteAssets();
  await importSettings(bannerFiles);
  console.log(
    `\n完成：posts=${posts}，banner 文件=${bannerFiles.length}，笔记图片=${noteAssets.length}，settings=1\n`
  );
  db.close();
}

main().catch((e) => {
  console.error("导入失败：", e);
  process.exit(1);
});
