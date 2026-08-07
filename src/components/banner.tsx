import type { BannerSettings } from "@/lib/settings-types";

/**
 * 首页顶部 banner。
 * 默认使用灰色纯色底（--banner-bg token）；设置图片后作为背景图铺满。
 */
export function Banner({
  banner,
  defaultTitle,
  defaultSubtitle,
}: {
  banner: BannerSettings;
  defaultTitle: string;
  defaultSubtitle: string;
}) {
  if (!banner.enabled) return null;

  const title = banner.title || defaultTitle;
  const subtitle = banner.subtitle || defaultSubtitle;

  return (
    <section
      className={
        "relative overflow-hidden bg-banner-bg " +
        (banner.image ? "text-white" : "text-banner-foreground")
      }
      style={
        banner.image
          ? {
              backgroundImage: `url(${banner.image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {banner.image && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/55 to-black/35"
          aria-hidden="true"
        />
      )}
      <div className="container-blog relative py-16 sm:py-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 text-lg opacity-90">{subtitle}</p>
          )}
        </div>
      </div>
    </section>
  );
}
