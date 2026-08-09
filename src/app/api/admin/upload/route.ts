import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { saveFile } from "@/lib/db";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif"]);

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "缺少文件" }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ ok: false, error: "仅支持 png/jpg/webp/svg/gif" }, { status: 400 });
  }

  const ext = file.type === "image/svg+xml" ? "svg" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : file.type === "image/jpeg" ? "jpg" : "png";
  const key = `banner-${Date.now()}.${ext}`;

  await saveFile(key, file.type, new Uint8Array(await file.arrayBuffer()));

  return NextResponse.json({ ok: true, url: `/api/files/${key}` });
}
