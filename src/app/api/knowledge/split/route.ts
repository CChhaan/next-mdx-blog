import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { splitNote } from "@/lib/ai/split";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { slug?: unknown; force?: unknown };
    const slug = String(body.slug ?? "").trim();
    if (!slug) {
      return NextResponse.json({ ok: false, error: "缺少 slug" }, { status: 400 });
    }
    const result = await splitNote(slug, Boolean(body.force));
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, data: result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "拆分失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
