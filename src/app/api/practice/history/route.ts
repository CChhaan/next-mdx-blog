import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { listRecords } from "@/lib/practice-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const records = await listRecords(50);
  return NextResponse.json({
    ok: true,
    data: records.map((r) => ({
      id: r.id,
      date: r.date,
      status: r.status,
      questionCount: r.questionCount,
      correctCount: r.correctCount,
    })),
  });
}
