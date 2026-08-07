"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  MDXEditor,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  linkPlugin,
  linkDialogPlugin,
  markdownShortcutPlugin,
  toolbarPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  BlockTypeSelect,
  CreateLink,
  ListsToggle,
  Separator,
} from "@mdxeditor/editor";
import type { ContentType, PostFrontmatter } from "@/lib/types";
import { TYPE_LABELS } from "@/components/post-card";
import { Button } from "@/components/ui/button";

const inputCls =
  "w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-ring/40";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </span>
      {children}
    </label>
  );
}

export function PostEditor({
  contentType,
  initialFrontmatter,
  initialContent,
  originalSlug,
}: {
  contentType: ContentType;
  initialFrontmatter?: PostFrontmatter;
  initialContent?: string;
  originalSlug: string;
}) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const isNew = !initialFrontmatter;

  const [title, setTitle] = useState(initialFrontmatter?.title ?? "");
  const [slug, setSlug] = useState(originalSlug);
  const [date, setDate] = useState(
    initialFrontmatter?.date ?? new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState(initialFrontmatter?.category ?? "");
  const [tags, setTags] = useState((initialFrontmatter?.tags ?? []).join(", "));
  const [summary, setSummary] = useState(initialFrontmatter?.summary ?? "");
  const [cover, setCover] = useState(initialFrontmatter?.cover ?? "");
  const [draft, setDraft] = useState(Boolean(initialFrontmatter?.draft));
  const [markdown, setMarkdown] = useState(initialContent ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function slugFromTitle(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  async function handleSave() {
    if (!title.trim()) {
      setError("标题不能为空");
      return;
    }
    const finalSlug = slug.trim() || slugFromTitle(title) || `post-${Date.now()}`;
    if (!finalSlug) {
      setError("slug 非法");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: contentType,
          slug: finalSlug,
          originalSlug,
          title: title.trim(),
          date,
          category: category.trim(),
          tags: tags
            .split(/[,，\s]+/)
            .map((t) => t.trim())
            .filter(Boolean),
          summary: summary.trim(),
          cover: cover.trim(),
          draft,
          content: markdown,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error ?? "保存失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container-blog max-w-6xl py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {TYPE_LABELS[contentType]} · {isNew ? "新建" : "编辑"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            {isNew ? "新建内容" : title || "编辑内容"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push("/admin")}>
            取消
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? "保存中…" : "保存"}
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-4">
          <Field label="标题" required>
            <input
              className={inputCls}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (isNew && !slug.trim()) setSlug(slugFromTitle(e.target.value));
              }}
              placeholder="文章标题"
            />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium text-foreground">正文（Markdown）</p>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <MDXEditor
                className={isDark ? "dark-theme" : "light-theme"}
                markdown={markdown}
                onChange={(md) => setMarkdown(md)}
                contentEditableClassName="px-4 py-3 min-h-[520px] outline-none text-[15px] leading-relaxed"
                plugins={[
                  toolbarPlugin({
                    toolbarClassName: "border-b border-border",
                    toolbarContents: () => (
                      <>
                        <UndoRedo />
                        <Separator />
                        <BlockTypeSelect />
                        <BoldItalicUnderlineToggles />
                        <ListsToggle />
                        <Separator />
                        <CreateLink />
                        <Separator />
                      </>
                    ),
                  }),
                  headingsPlugin(),
                  listsPlugin(),
                  quotePlugin(),
                  thematicBreakPlugin(),
                  linkPlugin(),
                  linkDialogPlugin(),
                  markdownShortcutPlugin(),
                ]}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              支持 Markdown 语法：标题、列表、引用、链接、分隔线等。
            </p>
          </div>
        </div>

        <aside className="space-y-4 rounded-xl border border-border bg-card p-4 lg:sticky lg:top-20">
          <h2 className="text-sm font-semibold text-muted-foreground">元数据</h2>
          <Field label="Slug（URL 标识，小写字母/数字/连字符）">
            <input
              className={inputCls}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-from-title"
            />
          </Field>
          <Field label="日期">
            <input
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="分类">
            <input
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="如：前端"
            />
          </Field>
          <Field label="标签（用逗号分隔）">
            <input
              className={inputCls}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Next.js, 笔记"
            />
          </Field>
          <Field label="封面图 URL（可选）">
            <input
              className={inputCls}
              value={cover}
              onChange={(e) => setCover(e.target.value)}
              placeholder="/xxx.png 或 https://…"
            />
          </Field>
          <Field label="摘要">
            <textarea
              className={inputCls}
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="一句话摘要，展示在卡片上"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={draft}
              onChange={(e) => setDraft(e.target.checked)}
            />
            草稿（保存后不在前台显示）
          </label>
        </aside>
      </div>

      {error && (
        <p className="mt-4 rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
