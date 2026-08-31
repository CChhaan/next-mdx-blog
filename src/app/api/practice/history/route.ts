import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { listRecords, countRecords } from "@/lib/practice-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get("pageSize") ?? "10") || 10));
  const offset = (page - 1) * pageSize;

  const [records, total] = await Promise.all([listRecords(pageSize, offset), countRecords()]);

  return NextResponse.json({
    ok: true,
    data: {
      records: records.map((r) => ({
        id: r.id,
        date: r.date,
        status: r.status,
        questionCount: r.questionCount,
        correctCount: r.correctCount,
      })),
      total,
      page,
      pageSize,
    },
  });
}
