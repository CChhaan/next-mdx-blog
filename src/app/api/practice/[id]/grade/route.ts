import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { submitAndGrade } from "@/lib/ai/practice";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Props) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  let body: { answers?: { index: number; answer: string }[] };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }

  if (!body.answers || !Array.isArray(body.answers)) {
    return NextResponse.json({ ok: false, error: "缺少 answers 字段" }, { status: 400 });
  }

  try {
    const { results } = await submitAndGrade(id, body.answers);
    return NextResponse.json({ ok: true, data: { results } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "判卷失败";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}