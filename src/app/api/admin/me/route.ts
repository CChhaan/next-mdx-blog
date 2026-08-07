import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";

export async function GET() {
  const admin = await isAdmin();
  return NextResponse.json({ admin, enabled: !!process.env.ADMIN_PASSWORD });
}