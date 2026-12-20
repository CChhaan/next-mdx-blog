import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { listSplitStatus } from "@/lib/points-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  try {
    const items = await listSplitStatus();
    return NextResponse.json({ ok: true, data: { items } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "读取状态失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
