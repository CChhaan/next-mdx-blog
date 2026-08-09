"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getThemePreset, presetToCss } from "@/lib/theme-presets";
import type { BlogSettings, SettingsPatch } from "@/lib/settings-types";
import { SECTION_KEYS } from "@/lib/settings-types";
import { SettingsPanel } from "@/components/settings/settings-panel";

const PREVIEW_ID = "blog-theme-preview";
const DRAFT_KEY = "blog_settings_draft";

type SettingsContextValue = {
  settings: BlogSettings;
  preview: BlogSettings;
  admin: boolean | null;
  adminEnabled: boolean;
  open: boolean;
  openPanel: () => void;
  closePanel: () => void;
  login: (password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  update: (patch: SettingsPatch) => void;
  save: () => Promise<boolean>;
  reset: () => void;
  saving: boolean;
  error: string | null;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings 必须在 SettingsProvider 内使用");
  return ctx;
}

/** 把某个预设的 CSS 变量注入为 <style>，实现即时换肤预览 */
function applyPresetPreview(presetId: string) {
  const preset = getThemePreset(presetId);
  let style = document.getElementById(PREVIEW_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = PREVIEW_ID;
    document.head.appendChild(style);
  }
  style.textContent = preset ? presetToCss(preset) : "";
}

function clearPresetPreview() {
  document.getElementById(PREVIEW_ID)?.remove();
}

export function SettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings: BlogSettings;
  children: ReactNode;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [draft, setDraft] = useState<BlogSettings>(initialSettings);
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [adminEnabled, setAdminEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 挂载时：读取登录态 + 恢复上次未保存的草稿
  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((d: { admin: boolean; enabled: boolean }) => {
        setAdmin(d.admin);
        setAdminEnabled(d.enabled);
      })
      .catch(() => setAdmin(false));

    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BlogSettings;
        const id = window.setTimeout(() => setDraft(parsed), 0);
        return () => window.clearTimeout(id);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const openPanel = useCallback(() => {
    setError(null);
    setOpen(true);
    applyPresetPreview(draft.themePreset);
  }, [draft.themePreset]);

  const closePanel = useCallback(() => {
    setOpen(false);
    clearPresetPreview();
    setDraft(settings);
  }, [settings]);

  const login = useCallback(async (password: string) => {
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        setAdmin(true);
        return true;
      }
      setError(data.error ?? "登录失败");
      return false;
    } catch {
      setError("网络错误");
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdmin(false);
    router.refresh();
  }, [router]);

  const update = useCallback((patch: SettingsPatch) => {
    setDraft((prev) => {
      const {
        sections: patchSections,
        banner: patchBanner,
        themePreset: patchThemePreset,
        ...rest
      } = patch;
      const next: BlogSettings = {
        ...prev,
        ...rest,
        banner: prev.banner,
        themePreset: patchThemePreset ?? prev.themePreset,
      };
      if (patchBanner) next.banner = { ...prev.banner, ...patchBanner };
      if (patchSections) {
        next.sections = { ...prev.sections };
        for (const key of SECTION_KEYS) {
          const partial = patchSections[key];
          if (partial)
            next.sections[key] = {
              ...next.sections[key],
              ...partial,
            };
        }
      }
      if (patchThemePreset) applyPresetPreview(patchThemePreset);
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const save = useCallback(async () => {
    if (!admin) return false;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        settings?: BlogSettings;
      };
      if (data.ok && data.settings) {
        localStorage.removeItem(DRAFT_KEY);
        setSettings(data.settings);
        setDraft(data.settings);
        setOpen(false);
        clearPresetPreview();
        router.refresh();
        return true;
      }
      setError(data.error ?? "保存失败");
      return false;
    } catch {
      setError("保存失败");
      return false;
    } finally {
      setSaving(false);
    }
  }, [admin, draft, router]);

  const reset = useCallback(() => {
    setDraft(settings);
    clearPresetPreview();
    localStorage.removeItem(DRAFT_KEY);
  }, [settings]);

  const preview = open ? draft : settings;

  return (
    <SettingsContext.Provider
      value={{
        settings,
        preview,
        admin,
        adminEnabled,
        open,
        openPanel,
        closePanel,
        login,
        logout,
        update,
        save,
        reset,
        saving,
        error,
      }}
    >
      {children}
      <SettingsPanel />
    </SettingsContext.Provider>
  );
}
