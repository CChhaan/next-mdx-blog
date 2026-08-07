import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { isAdmin } from "@/lib/admin";

const BANNER_DIR = path.join(process.cwd(), "public", "banner");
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
  const filename = `banner-${Date.now()}.${ext}`;

  if (!fs.existsSync(BANNER_DIR)) fs.mkdirSync(BANNER_DIR, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(BANNER_DIR, filename), buffer);

  return NextResponse.json({ ok: true, url: `/banner/${filename}` });
}