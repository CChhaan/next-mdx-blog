"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** 路由切换时在页面顶部显示一条细进度条，给出即时反馈 */
export function RouteProgress() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const firstRender = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pathname]);

  if (!loading) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] h-0.5 bg-primary/10" role="progressbar" aria-label="页面加载中">
      <div className="h-full w-full origin-left animate-pulse bg-primary" />
    </div>
  );
}
