import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getPoints } from "@/lib/points-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ ok: false, error: "缺少 slug" }, { status: 400 });
  }
  try {
    const points = await getPoints(slug);
    return NextResponse.json({ ok: true, data: { points } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "读取考点失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
