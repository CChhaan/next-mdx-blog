"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { SearchResult } from "@/app/api/search/route";
import { TYPE_LABELS } from "@/components/post-card";

type Status = "idle" | "loading" | "done";

export function SearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      setStatus("loading");
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { results: SearchResult[] };
        setResults(data.results);
        setStatus("done");
      } catch {
        setResults([]);
        setStatus("done");
      }
    }, 250);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [query, open]);

  if (!open) return null;

  function handleQueryChange(value: string) {
    setQuery(value);
    if (!value.trim()) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setResults([]);
      setStatus("idle");
    }
  }

  const modal = (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 top-0 mx-auto mt-24 w-full max-w-xl px-4">
        <div className="overflow-hidden rounded-xl border border-border bg-background shadow-xl">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-muted-foreground"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="搜索标题、摘要、正文、分类或标签…"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              ESC
            </button>
          </div>

          <div className="max-h-[50vh] overflow-y-auto p-2">
            {status === "idle" && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                输入关键词开始搜索
              </p>
            )}
            {status === "loading" && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                搜索中…
              </p>
            )}
            {status === "done" && results.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                没有找到相关内容
              </p>
            )}
            {results.map((r) => (
              <Link
                key={`${r.type}-${r.slug}`}
                href={r.href}
                onClick={onClose}
                className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                    {r.title}
                  </span>
                  <span className="shrink-0 rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {TYPE_LABELS[r.type as keyof typeof TYPE_LABELS] ?? r.type}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {r.summary || r.date}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}