import { NextResponse } from "next/server";
import { isAdmin, setAdminCookie } from "@/lib/admin";

export async function POST(req: Request) {
  if (await isAdmin()) {
    return NextResponse.json({ ok: true, admin: true });
  }

  let password = "";
  try {
    const body = (await req.json()) as { password?: string };
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }

  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ ok: false, error: "口令错误" }, { status: 401 });
  }

  await setAdminCookie();
  return NextResponse.json({ ok: true, admin: true });
}