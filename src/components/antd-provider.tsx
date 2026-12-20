"use client";

import { ConfigProvider, theme } from "antd";
import { useTheme } from "next-themes";

/** Ant Design 全局主题：与站点现有的墨绿主色、深浅色主题保持一致 */
export function AntdProvider({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  // 跟随站点主题：浅色用深墨绿，暗色用亮墨绿（对应 theme.css 的 --primary）
  const primary = isDark ? "#79C3A0" : "#2F6A4E";

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: primary,
          colorInfo: primary,
          colorSuccess: primary,
          // 与站点现有组件的圆角（0.3rem ≈ 5px）保持一致
          borderRadius: 5,
          // 去掉 Ant Design 自带的阴影，跟站点扁平风格统一
          boxShadow: "none",
          boxShadowSecondary: "none",
          fontFamily: "inherit",
        },
        components: {
          Card: { headerFontSize: 15 },
          Button: {
            fontWeight: 500,
            defaultShadow: "none",
            primaryShadow: "none",
            dangerShadow: "none",
          },
          Input: { activeShadow: "none" },
          InputNumber: { boxShadow: "none" },
          Select: { boxShadow: "none" },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
