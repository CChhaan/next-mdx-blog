import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { listSplitStatus } from "@/lib/points-db";
import { splitNote } from "@/lib/ai/split";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as { force?: unknown };
    const force = Boolean(body.force);
    const statuses = await listSplitStatus();
    const targets = statuses.filter((s) => force || s.needsResplit);
    const results = [];
    for (const t of targets) {
      results.push(await splitNote(t.slug, force));
    }
    const succeeded = results.filter((r) => r.ok).length;
    const totalPoints = results.reduce((sum, r) => sum + (r.ok ? r.count : 0), 0);
    return NextResponse.json({
      ok: true,
      data: { processed: results.length, succeeded, totalPoints, results },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "批量拆分失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
