import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getTodayQuiz } from "@/lib/ai/practice";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  try {
    const { record, isNew } = await getTodayQuiz();
    return NextResponse.json({ ok: true, data: { record, isNew } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "生成失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}