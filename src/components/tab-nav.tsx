"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type TabItem = {
  href: string;
  label: string;
  active?: boolean;
  count?: number;
};

/**
 * 左侧竖排导航 tab。
 * 高亮规则：显式传入 active，否则按 href 前缀匹配当前路径。
 */
export function SideTabNav({ items }: { items: TabItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex w-44 shrink-0 flex-col gap-1 border-r border-border bg-card/40 p-3">
      {items.map((item) => {
        const active =
          item.active ??
          (item.href === "/admin"
            ? pathname === "/admin"
            : item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href) || pathname === item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="text-xs text-muted-foreground">{item.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}