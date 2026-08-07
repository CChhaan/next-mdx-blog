"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { siteConfig } from "@/site.config";

const G = siteConfig.giscus;
const enabled = Boolean(G.repo && G.repoId && G.category && G.categoryId);

export function Giscus() {
  const { resolvedTheme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !ref.current) return;

    const container = ref.current;
    container.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";

    const data: Record<string, string> = {
      repo: G.repo,
      "repo-id": G.repoId,
      category: G.category,
      "category-id": G.categoryId,
      mapping: "pathname",
      strict: "1",
      reactionsEnabled: "1",
      emitMetadata: "0",
      inputPosition: "top",
      theme: resolvedTheme === "dark" ? "dark_dimmed" : "light",
      lang: G.lang,
      loading: "lazy",
    };

    for (const [key, value] of Object.entries(data)) {
      script.setAttribute(`data-${key}`, value);
    }

    container.appendChild(script);
  }, [resolvedTheme]);

  return (
    <section className="mt-12 border-t border-border pt-8">
      <h2 className="mb-4 text-lg font-semibold">评论</h2>
      {enabled ? (
        <div ref={ref} />
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          评论区尚未启用。在 <code>src/site.config.ts</code> 的 giscus 中填入你的仓库与
          GitHub Discussions 配置即可开启。
        </div>
      )}
    </section>
  );
}