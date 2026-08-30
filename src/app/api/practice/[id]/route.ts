import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getRecord, getAnswers } from "@/lib/practice-db";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Props) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  const record = await getRecord(id);
  if (!record) {
    return NextResponse.json({ ok: false, error: "记录不存在" }, { status: 404 });
  }

  const answers = await getAnswers(id);
  return NextResponse.json({ ok: true, data: { record, answers } });
}