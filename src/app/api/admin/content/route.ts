import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import {
  assertValidType,
  deletePost,
  sanitizeSlug,
  writePost,
} from "@/lib/content-admin";

type ContentBody = {
  type: string;
  slug: string;
  originalSlug?: string;
  title?: string;
  date?: string;
  category?: string;
  tags?: string[];
  summary?: string;
  cover?: string;
  draft?: boolean;
  content?: string;
};

function parseType(req: Request) {
  const url = new URL(req.url);
  return { type: url.searchParams.get("type"), slug: url.searchParams.get("slug") };
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  let body: ContentBody;
  try {
    body = (await req.json()) as ContentBody;
  } catch {
    return NextResponse.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }

  try {
    const type = assertValidType(body.type ?? "");
    if (!body.slug) throw new Error("slug 不能为空");
    const slug = sanitizeSlug(body.slug);
    const originalSlug = body.originalSlug ? sanitizeSlug(body.originalSlug) : slug;

    const title = (body.title ?? "").trim();
    if (!title) throw new Error("标题不能为空");

    const frontmatter = {
      title,
      date: String(body.date ?? new Date().toISOString().slice(0, 10)),
      category: body.category?.trim() || undefined,
      tags: Array.isArray(body.tags)
        ? body.tags.map(String).filter(Boolean)
        : undefined,
      summary: body.summary?.trim() || undefined,
      cover: body.cover?.trim() || undefined,
      draft: Boolean(body.draft),
    };

    // 若 slug 变更，删除旧文件
    if (originalSlug !== slug) {
      await deletePost(type, originalSlug);
    }
    await writePost(type, slug, frontmatter, body.content ?? "");

    return NextResponse.json({ ok: true, type, slug });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "保存失败" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  const { type, slug } = parseType(req);
  if (!type || !slug) {
    return NextResponse.json({ ok: false, error: "缺少参数" }, { status: 400 });
  }
  try {
    const normalizedType = assertValidType(type);
    const normalizedSlug = sanitizeSlug(slug);
    const deleted = await deletePost(normalizedType, normalizedSlug);
    if (!deleted) {
      return NextResponse.json({ ok: false, error: "内容不存在" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "删除失败" },
      { status: 400 }
    );
  }
}