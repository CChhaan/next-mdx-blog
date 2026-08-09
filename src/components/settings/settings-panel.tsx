"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useSettings } from "@/components/settings/settings-provider";
import { THEME_PRESETS, DEFAULT_THEME_PRESET } from "@/lib/theme-presets";
import { Button } from "@/components/ui/button";
import { SECTION_KEYS, type NavItem, type SectionKey } from "@/lib/settings-types";

const SECTION_LABELS: Record<SectionKey, string> = {
  notes: "笔记",
  summaries: "总结",
  works: "作品",
  statuses: "说说",
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-ring/40";

export function SettingsPanel() {
  const ctx = useSettings();
  const [busy, setBusy] = useState(false);

  if (!ctx.open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={ctx.closePanel}
        aria-hidden="true"
      />
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-background shadow-lg">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold">站点设置</h2>
          <button
            type="button"
            onClick={ctx.closePanel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="关闭"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {ctx.admin === null ? (
            <p className="py-8 text-center text-sm text-muted-foreground">加载中…</p>
          ) : ctx.admin ? (
            <SettingsForm busy={busy} setBusy={setBusy} />
          ) : ctx.adminEnabled ? (
            <LoginForm />
          ) : (
            <div className="py-8 text-center text-sm text-muted-foreground">
              未配置后台口令。
              <br />
              在 <code className="text-foreground">.env.local</code> 中设置
              <code className="text-foreground"> ADMIN_PASSWORD</code> 后重启即可。
            </div>
          )}
        </div>

        {ctx.admin && (
          <footer className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-4">
            <Button size="sm" onClick={() => void ctx.save()} disabled={ctx.saving || busy}>
              {ctx.saving ? "保存中…" : "保存并应用"}
            </Button>
            <Button size="sm" variant="outline" onClick={ctx.reset}>
              重置为已保存
            </Button>
            <Link
              href="/admin"
              className="ml-auto text-sm text-primary hover:underline"
              onClick={ctx.closePanel}
            >
              后台管理 →
            </Link>
          </footer>
        )}
      </div>
    </div>
  );
}

function LoginForm() {
  const ctx = useSettings();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    await ctx.login(password);
    setSubmitting(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 py-4">
      <Field label="管理口令">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="请输入 ADMIN_PASSWORD"
          className={inputCls}
          autoFocus
        />
      </Field>
      {ctx.error && <p className="text-sm text-danger">{ctx.error}</p>}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "校验中…" : "登录"}
      </Button>
      <p className="text-xs text-muted-foreground">
        登录后即可修改站点名称、导航、主题与 banner，并进入后台编辑内容。
      </p>
    </form>
  );
}

type SettingsTab = "basic" | "sections" | "appearance" | "nav" | "account";

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: "basic", label: "基本信息" },
  { id: "sections", label: "分栏标题" },
  { id: "appearance", label: "外观" },
  { id: "nav", label: "导航" },
  { id: "account", label: "账号" },
];

function SettingsForm({
  busy,
  setBusy,
}: {
  busy: boolean;
  setBusy: (v: boolean) => void;
}) {
  const ctx = useSettings();
  const draft = ctx.preview;
  const [tab, setTab] = useState<SettingsTab>("basic");

  function set(patch: Parameters<typeof ctx.update>[0]) {
    ctx.update(patch);
  }

  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setUploadStatus(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (data.ok && data.url) {
        set({ banner: { image: data.url } });
        setUploadStatus("已上传");
      } else {
        setUploadStatus(data?.error || "上传失败");
      }
    } catch {
      setUploadStatus("上传失败（网络错误）");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  const tabNav = (
    <div className="flex flex-wrap gap-1 border-b border-border pb-3">
      {SETTINGS_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setTab(t.id)}
          className={
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors " +
            (tab === t.id
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground")
          }
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  const basicPanel = (
    <section className="space-y-3">
      <Field label="站点名称">
        <input
          className={inputCls}
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
        />
      </Field>
      <Field label="作者">
        <input
          className={inputCls}
          value={draft.author}
          onChange={(e) => set({ author: e.target.value })}
        />
      </Field>
      <Field label="简介">
        <textarea
          className={inputCls}
          rows={2}
          value={draft.bio}
          onChange={(e) => set({ bio: e.target.value })}
        />
      </Field>
    </section>
  );

  const sectionsPanel = (
    <section className="space-y-4">
      {SECTION_KEYS.map((key) => (
        <div key={key} className="space-y-2">
          <span className="block text-xs font-medium text-foreground">
            {SECTION_LABELS[key]}
          </span>
          <Field label="标题">
            <input
              className={inputCls}
              value={draft.sections[key].title}
              onChange={(e) =>
                set({
                  sections: {
                    [key]: {
                      title: e.target.value,
                      subtitle: draft.sections[key].subtitle,
                    },
                  },
                })
              }
            />
          </Field>
          <Field label="副标题">
            <input
              className={inputCls}
              value={draft.sections[key].subtitle}
              onChange={(e) =>
                set({
                  sections: {
                    [key]: {
                      title: draft.sections[key].title,
                      subtitle: e.target.value,
                    },
                  },
                })
              }
            />
          </Field>
        </div>
      ))}
    </section>
  );

  const appearancePanel = (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground">主题配色</h3>
        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => set({ themePreset: p.id })}
              className={
                "rounded-lg border px-2 py-2.5 text-center text-xs transition-colors " +
                (draft.themePreset === p.id
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground hover:border-primary/40")
              }
            >
              <span
                className="mb-1.5 block h-3 w-full rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${p.light["--primary"]}, ${p.light["--accent"]}, ${p.light["--accent-2"]})`,
                }}
              />
              {p.name}
              {p.id === DEFAULT_THEME_PRESET && (
                <span className="ml-1 rounded bg-muted px-1 text-[10px] text-muted-foreground">
                  默认
                </span>
              )}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {THEME_PRESETS.find((p) => p.id === draft.themePreset)?.description}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={draft.themePreset === DEFAULT_THEME_PRESET}
          onClick={() => set({ themePreset: DEFAULT_THEME_PRESET })}
        >
          恢复默认皮肤
        </Button>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground">首页 Banner</h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={draft.banner.enabled}
            onChange={(e) => set({ banner: { enabled: e.target.checked } })}
          />
          显示 banner（默认灰色纯色底）
        </label>
        <Field label="背景图 URL（留空 = 灰色底）">
          <div className="flex items-start gap-2">
            <input
              className={inputCls}
              value={draft.banner.image}
              onChange={(e) => set({ banner: { image: e.target.value } })}
              placeholder="/banner/xxx.png 或 https://…"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!draft.banner.image}
              onClick={() => set({ banner: { image: "" } })}
              className="shrink-0"
            >
              清除
            </Button>
          </div>
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            上传背景图
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              {busy ? "上传中…" : "选择文件上传"}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
              onChange={(e) => void handleUpload(e)}
              disabled={busy}
              className="sr-only"
            />
          </div>
          {uploadStatus && (
            <p className="mt-1 text-xs text-muted-foreground">{uploadStatus}</p>
          )}
        </div>
        <Field label="标题（留空用站点名）">
          <input
            className={inputCls}
            value={draft.banner.title}
            onChange={(e) => set({ banner: { title: e.target.value } })}
          />
        </Field>
        <Field label="副文案（留空用简介）">
          <input
            className={inputCls}
            value={draft.banner.subtitle}
            onChange={(e) => set({ banner: { subtitle: e.target.value } })}
          />
        </Field>
      </section>
    </div>
  );

  const navPanel = (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground">
        顶部导航（顺序即显示顺序）
      </h3>
      {draft.nav.map((item, index) => (
        <NavRow
          key={`${item.href}-${index}`}
          item={item}
          index={index}
          onChange={(next) => {
            const nav = draft.nav.map((n, i) => (i === index ? next : n));
            set({ nav });
          }}
          onRemove={() => {
            const nav = draft.nav.filter((_, i) => i !== index);
            set({ nav });
          }}
          onMove={(dir) => {
            const nav = [...draft.nav];
            const target = index + dir;
            if (target < 0 || target >= nav.length) return;
            [nav[index], nav[target]] = [nav[target], nav[index]];
            set({ nav });
          }}
        />
      ))}
      <Button
        size="sm"
        variant="outline"
        onClick={() => set({ nav: [...draft.nav, { href: "/", label: "新页面" }] })}
      >
        + 添加导航项
      </Button>
    </section>
  );

  const accountPanel = (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground">登录</h3>
      <Button size="sm" variant="ghost" onClick={() => void ctx.logout()}>
        退出登录
      </Button>
    </section>
  );

  const active =
    tab === "basic"
      ? basicPanel
      : tab === "sections"
        ? sectionsPanel
        : tab === "appearance"
          ? appearancePanel
          : tab === "nav"
            ? navPanel
            : accountPanel;

  return (
    <div className="space-y-5">
      {tabNav}
      {active}
      {ctx.error && <p className="text-sm text-danger">{ctx.error}</p>}
    </div>
  );
}

function NavRow({
  item,
  index,
  onChange,
  onRemove,
  onMove,
}: {
  item: NavItem;
  index: number;
  onChange: (next: NavItem) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        className={inputCls}
        value={item.href}
        placeholder="/path"
        onChange={(e) => onChange({ ...item, href: e.target.value })}
      />
      <input
        className={inputCls}
        value={item.label}
        placeholder="名称"
        onChange={(e) => onChange({ ...item, label: e.target.value })}
      />
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
          aria-label="上移"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === 0}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
          aria-label="下移"
        >
          ↓
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-danger hover:bg-muted"
          aria-label="删除"
        >
          ×
        </button>
      </div>
    </div>
  );
}
