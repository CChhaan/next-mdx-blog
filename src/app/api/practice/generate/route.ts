import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getTodayQuiz } from "@/lib/ai/practice";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      count?: unknown;
      mode?: unknown;
      compRatio?: unknown;
      force?: unknown;
    };
    const mode = ["comprehensive", "point", "mixed"].includes(String(body.mode))
      ? (String(body.mode) as "comprehensive" | "point" | "mixed")
      : "mixed";
    const { record, isNew } = await getTodayQuiz({
      count: Number(body.count) || 10,
      mode,
      compRatio: Number(body.compRatio) || 0,
      force: Boolean(body.force),
    });
    return NextResponse.json({ ok: true, data: { record, isNew } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "生成失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
