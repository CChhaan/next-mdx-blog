import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getResolvedSettings, saveSettings, type BlogSettings } from "@/lib/settings";

export async function GET() {
  return NextResponse.json({ settings: await getResolvedSettings() });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<BlogSettings>;
    const saved = await saveSettings(body);
    return NextResponse.json({ ok: true, settings: saved });
  } catch {
    return NextResponse.json({ ok: false, error: "设置保存失败" }, { status: 400 });
  }
}