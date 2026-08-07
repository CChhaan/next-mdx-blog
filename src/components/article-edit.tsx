"use client";

import Link from "next/link";
import { useSettings } from "@/components/settings/settings-provider";
import type { Post } from "@/lib/content";

export function ArticleEditButton({ post }: { post: Post }) {
  const { admin } = useSettings();
  if (!admin) return null;

  const href =
    `/admin/edit?type=${encodeURIComponent(post.type)}` +
    `&slug=${encodeURIComponent(post.slug)}`;

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        <path d="m15 5 4 4" />
      </svg>
      编辑
    </Link>
  );
}