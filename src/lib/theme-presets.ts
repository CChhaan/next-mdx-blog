/**
 * 主题预设（换肤）
 * =====================================================
 * 每个预设提供浅色/深色两套 CSS 变量覆盖值，用于替换 theme.css 中的默认配色。
 * 既可在服务端随 settings 注入（持久化生效），也可在设置面板中做即时预览。
 */

export type ThemePresetId = "moss" | "coffee" | "graphite";

export type ThemePreset = {
  id: ThemePresetId;
  name: string;
  description: string;
  light: Record<string, string>;
  dark: Record<string, string>;
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "moss",
    name: "墨绿原木",
    description: "沉静的森林绿与温暖的木色。",
    light: {
      "--primary": "hsl(152 38% 30%)",
      "--primary-foreground": "hsl(0 0% 100%)",
      "--accent": "hsl(28 45% 45%)",
      "--accent-2": "hsl(38 70% 48%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(152 38% 30%)",
    },
    dark: {
      "--primary": "hsl(152 38% 62%)",
      "--primary-foreground": "hsl(152 45% 12%)",
      "--accent": "hsl(28 50% 60%)",
      "--accent-2": "hsl(38 75% 62%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(152 38% 62%)",
    },
  },
  {
    id: "coffee",
    name: "暖咖",
    description: "咖啡与焦糖的暖色调。",
    light: {
      "--primary": "hsl(20 45% 30%)",
      "--primary-foreground": "hsl(0 0% 100%)",
      "--accent": "hsl(28 55% 42%)",
      "--accent-2": "hsl(38 80% 45%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(20 45% 30%)",
    },
    dark: {
      "--primary": "hsl(24 45% 60%)",
      "--primary-foreground": "hsl(20 50% 12%)",
      "--accent": "hsl(28 55% 58%)",
      "--accent-2": "hsl(38 80% 60%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(24 45% 60%)",
    },
  },
  {
    id: "graphite",
    name: "石墨",
    description: "克制冷静的蓝灰。",
    light: {
      "--primary": "hsl(215 30% 35%)",
      "--primary-foreground": "hsl(0 0% 100%)",
      "--accent": "hsl(200 25% 45%)",
      "--accent-2": "hsl(175 40% 42%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(215 30% 35%)",
    },
    dark: {
      "--primary": "hsl(215 30% 65%)",
      "--primary-foreground": "hsl(215 40% 12%)",
      "--accent": "hsl(200 28% 60%)",
      "--accent-2": "hsl(175 40% 60%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--ring": "hsl(215 30% 65%)",
    },
  },
];

export function getThemePreset(id: string): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id);
}

export function presetToCss(preset: ThemePreset): string {
  const light = Object.entries(preset.light)
    .map(([k, v]) => `${k}: ${v};`)
    .join("\n  ");
  const dark = Object.entries(preset.dark)
    .map(([k, v]) => `${k}: ${v};`)
    .join("\n  ");
  return `:root {\n  ${light}\n}\n.dark {\n  ${dark}\n}`;
}
