/**
 * 设置类型（客户端/服务端共用，纯类型，不含 server-only 依赖）
 */

export type NavItem = {
  href: string;
  label: string;
};

export type BannerSettings = {
  enabled: boolean;
  image: string;
  title: string;
  subtitle: string;
};

export type ThemePresetId = "moss" | "coffee" | "graphite" | "aurora";

/** 列表页的分栏：标题 + 副标题（可自定义） */
export type SectionSettings = {
  title: string;
  subtitle: string;
};

export type SectionKey = "notes" | "summaries" | "works" | "statuses";

export type Sections = Record<SectionKey, SectionSettings>;

export type BlogSettings = {
  name: string;
  author: string;
  bio: string;
  nav: NavItem[];
  themePreset: ThemePresetId;
  banner: BannerSettings;
  sections: Sections;
};

export const SECTION_KEYS: SectionKey[] = [
  "notes",
  "summaries",
  "works",
  "statuses",
];

/** 设置的部分更新（banner / sections 支持深合并） */
export type SettingsPatch = Partial<Omit<BlogSettings, "banner" | "sections">> & {
  banner?: Partial<BannerSettings>;
  sections?: Partial<Sections>;
};
