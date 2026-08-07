import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/**
 * 后台口令（本地管理模式）
 * =====================================================
 * 口令来自环境变量 ADMIN_PASSWORD（见 .env.example）。
 * 校验通过后写入一个 HttpOnly cookie，此后 /api/admin/* 与 /admin 页面据此放行。
 * 纯本地开发足够；如需更强的安全，请换成签名 Session（见文档说明）。
 */

const COOKIE_NAME = "blog_admin";

function adminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD;
}

function hash(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** 是否已登录（读 cookie 对比口令哈希） */
export async function isAdmin(): Promise<boolean> {
  const pw = adminPassword();
  if (!pw) return false;
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  return !!value && value === hash(pw);
}

/** 设置登录 cookie */
export async function setAdminCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, hash(adminPassword() ?? ""), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** 清除登录 cookie */
export async function clearAdminCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}