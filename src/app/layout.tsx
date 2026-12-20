import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { AntdProvider } from "@/components/antd-provider";
import { RouteProgress } from "@/components/route-progress";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SettingsProvider } from "@/components/settings/settings-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { siteConfig } from "@/site.config";
import { getResolvedSettings } from "@/lib/settings";
import { getThemePreset, presetToCss } from "@/lib/theme-presets";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.bio,
  metadataBase: new URL(siteConfig.url),
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getResolvedSettings();
  const preset = getThemePreset(settings.themePreset);

  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <head>
        {preset && (
          <style
            id="theme-preset"
            dangerouslySetInnerHTML={{ __html: presetToCss(preset) }}
          />
        )}
      </head>
      <body className="flex min-h-screen flex-col">
        <RouteProgress />
        <AntdRegistry>
          <ThemeProvider>
            <AntdProvider>
              <SettingsProvider initialSettings={settings}>
                <Header />
                <main className="flex-1">{children}</main>
                <Footer
                  name={settings.name}
                  author={settings.author}
                  socials={siteConfig.socials}
                />
              </SettingsProvider>
            </AntdProvider>
          </ThemeProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
