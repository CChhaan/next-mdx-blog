import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getPointsByIds } from "@/lib/points-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (ids.length === 0) {
    return NextResponse.json({ ok: true, data: { points: [] } });
  }
  try {
    const points = await getPointsByIds(ids);
    const clean = points.map(({ embedding: _embedding, ...p }) => p);
    return NextResponse.json({ ok: true, data: { points: clean } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "读取知识点失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
