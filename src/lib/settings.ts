import "server-only";
import { siteConfig } from "@/site.config";
import { DEFAULT_THEME_PRESET } from "@/lib/theme-presets";
import { getSettingsData, saveSettingsData } from "@/lib/db";
import type {
  BlogSettings,
  NavItem,
  SectionKey,
  Sections,
  ThemePresetId,
} from "@/lib/settings-types";

export type {
  BlogSettings,
  NavItem,
  SectionKey,
  Sections,
  ThemePresetId,
};

export type ResolvedSettings = BlogSettings;

function defaultSettings(): ResolvedSettings {
  return {
    name: siteConfig.name,
    author: siteConfig.author,
    bio: siteConfig.bio,
    nav: siteConfig.nav,
    themePreset: DEFAULT_THEME_PRESET,
    banner: {
      enabled: true,
      image: "",
      title: siteConfig.name,
      subtitle: siteConfig.bio,
    },
    sections: defaultSections(),
  };
}

function defaultSections(): Sections {
  return {
    notes: {
      title: siteConfig.sections.notes.title,
      subtitle: siteConfig.sections.notes.description,
    },
    summaries: {
      title: siteConfig.sections.summaries.title,
      subtitle: siteConfig.sections.summaries.description,
    },
    works: {
      title: siteConfig.sections.works.title,
      subtitle: siteConfig.sections.works.description,
    },
    statuses: {
      title: siteConfig.sections.statuses.title,
      subtitle: siteConfig.sections.statuses.description,
    },
  };
}

/** 读取持久化设置（Turso settings 表），未保存过则返回默认 */
export async function getResolvedSettings(): Promise<ResolvedSettings> {
  const defaults = defaultSettings();
  try {
    const raw = await getSettingsData();
    if (!raw) return defaults;
    const data = JSON.parse(raw) as Partial<BlogSettings>;
    return normalize(data, defaults);
  } catch {
    return defaults;
  }
}

/** 保存设置（写入前做归一化，保证结构完整） */
export async function saveSettings(input: Partial<BlogSettings>): Promise<ResolvedSettings> {
  const resolved = normalize(input, await getResolvedSettings());
  await saveSettingsData(JSON.stringify(resolved));
  return resolved;
}

function normalize(
  input: Partial<BlogSettings>,
  base: ResolvedSettings
): ResolvedSettings {
  const themePreset = isThemePreset(input.themePreset)
    ? input.themePreset
    : base.themePreset;

  return {
    name: clean(input.name, base.name),
    author: clean(input.author, base.author),
    bio: clean(input.bio, base.bio),
    nav: Array.isArray(input.nav) && input.nav.length > 0
      ? input.nav
          .filter((n) => n && typeof n.href === "string" && typeof n.label === "string")
          .map((n) => ({ href: n.href, label: n.label }))
      : base.nav,
    themePreset,
    banner: {
      enabled: typeof input.banner?.enabled === "boolean"
        ? input.banner.enabled
        : base.banner.enabled,
      image: typeof input.banner?.image === "string"
        ? input.banner.image.trim()
        : base.banner.image,
      title: clean(input.banner?.title, base.banner.title),
      subtitle: clean(input.banner?.subtitle, base.banner.subtitle),
    },
    sections: normalizeSections(input.sections, base.sections),
  };
}

function normalizeSections(input: Partial<Sections> | undefined, base: Sections): Sections {
  const result = { ...base };
  if (input && typeof input === "object") {
    for (const key of Object.keys(base) as SectionKey[]) {
      const item = input[key];
      if (item && typeof item === "object") {
        result[key] = {
          title: clean(item.title, base[key].title),
          subtitle: clean(item.subtitle, base[key].subtitle),
        };
      }
    }
  }
  return result;
}

function clean(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function isThemePreset(value: unknown): value is ThemePresetId {
  return (
    value === "moss" ||
    value === "coffee" ||
    value === "graphite" ||
    value === "aurora"
  );
}
