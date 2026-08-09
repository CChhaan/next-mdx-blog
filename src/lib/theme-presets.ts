/**
 * 主题皮肤（换肤）
 * =====================================================
 * 每套皮肤提供浅色/深色两套 CSS 变量覆盖值（light/dark），替换 theme.css 中的默认配色；
 * 另可选携带一段「专属装饰 CSS」（css 字段），随皮肤一起注入，切换皮肤时一并消失。
 *
 * 注入顺序：theme-preset <style> 位于 head 中样式表 <link> 之后，
 * 因此同优先级下皮肤覆盖块的声明会优先于所有 .css 文件（含 custom.css）。
 * → 装饰特效请写进皮肤自己的 css 字段；custom.css 只放全局微调。
 *
 * 默认皮肤 = moss（仅覆盖几个强调色，视觉等价于当前 theme.css 原样外观）。
 */

export type ThemePresetId = "moss" | "coffee" | "graphite" | "aurora";

export type ThemePreset = {
  id: ThemePresetId;
  name: string;
  description: string;
  light: Record<string, string>;
  dark: Record<string, string>;
  /** 专属装饰 CSS：仅在该皮肤激活时注入 */
  css?: string;
};

/** 默认皮肤：回到它即等于「当前项目的原始 CSS」外观 */
export const DEFAULT_THEME_PRESET = "moss";

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "moss",
    name: "墨绿原木",
    description: "默认皮肤。沉静的森林绿与温暖的木色（即项目原始配色）。",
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
  {
    id: "aurora",
    name: "晨光·星海",
    description: "白昼如晨光暖心（琥珀/珊瑚/暖金），深夜里是星海与极光（赛博青/星蓝/星金）。",
    light: {
      "--background": "hsl(45 35% 98%)",
      "--foreground": "hsl(230 18% 16%)",
      "--muted": "hsl(40 30% 93%)",
      "--muted-foreground": "hsl(230 10% 42%)",
      "--card": "hsl(42 45% 99%)",
      "--card-foreground": "hsl(230 18% 16%)",
      "--card-border": "hsl(35 20% 88%)",
      "--popover": "hsl(42 45% 99%)",
      "--popover-foreground": "hsl(230 18% 16%)",
      "--primary": "hsl(30 70% 42%)",
      "--primary-foreground": "hsl(40 90% 98%)",
      "--accent": "hsl(24 70% 46%)",
      "--accent-2": "hsl(45 68% 44%)",
      "--accent-foreground": "hsl(0 0% 100%)",
      "--warning": "hsl(38 88% 44%)",
      "--danger": "hsl(0 72% 48%)",
      "--banner-bg": "hsl(38 40% 93%)",
      "--banner-foreground": "hsl(235 20% 32%)",
      "--border": "hsl(35 20% 87%)",
      "--ring": "hsl(30 70% 42%)",
      "--c-shadow-sm": "0 1px 2px hsl(25 40% 30% / 0.05)",
      "--c-shadow-md": "0 4px 12px hsl(25 40% 30% / 0.09)",
      "--c-shadow-lg": "0 12px 32px hsl(25 40% 30% / 0.14)",
    },
    dark: {
      "--background": "hsl(238 35% 6%)",
      "--foreground": "hsl(220 20% 94%)",
      "--muted": "hsl(236 25% 12%)",
      "--muted-foreground": "hsl(228 12% 62%)",
      "--card": "hsl(236 22% 9%)",
      "--card-foreground": "hsl(220 20% 94%)",
      "--card-border": "hsl(235 20% 17%)",
      "--popover": "hsl(237 25% 8%)",
      "--popover-foreground": "hsl(220 20% 94%)",
      "--primary": "hsl(190 85% 58%)",
      "--primary-foreground": "hsl(190 80% 10%)",
      "--accent": "hsl(262 70% 66%)",
      "--accent-2": "hsl(42 95% 58%)",
      "--accent-foreground": "hsl(262 60% 95%)",
      "--warning": "hsl(42 92% 60%)",
      "--danger": "hsl(0 72% 62%)",
      "--banner-bg": "hsl(236 30% 10%)",
      "--banner-foreground": "hsl(220 12% 74%)",
      "--border": "hsl(235 20% 18%)",
      "--ring": "hsl(190 85% 58%)",
      "--c-shadow-sm": "0 1px 2px hsl(230 60% 2% / 0.4)",
      "--c-shadow-md": "0 4px 12px hsl(230 60% 2% / 0.5)",
      "--c-shadow-lg": "0 12px 32px hsl(230 60% 2% / 0.6)",
    },
    css: String.raw`
      /* ---------- 页面底色（白天：阳光暖纸 / 夜间：深海星空） ---------- */
      body {
        background-color: var(--background);
        background-image:
          linear-gradient(180deg, hsl(46 35% 98%) 0%, hsl(45 30% 97%) 48%, hsl(48 25% 99%) 100%);
        background-attachment: fixed;
      }
      .dark body {
        background-color: var(--background);
        background-image:
          repeating-linear-gradient(0deg, hsl(190 90% 80% / 0.05) 0 1px, transparent 1px 34px),
          repeating-linear-gradient(90deg, hsl(190 90% 80% / 0.04) 0 1px, transparent 1px 34px),
          linear-gradient(180deg, hsl(242 40% 7%) 0%, hsl(238 35% 6%) 52%, hsl(256 46% 5%) 100%);
        background-attachment: fixed;
      }

      /* ---------- html::before：白天暖光斑缓漂 / 夜间极光缓漂（仅 transform+opacity 合成） ---------- */
      html::before {
        content: "";
        position: fixed;
        inset: -12%;
        z-index: -1;
        pointer-events: none;
        will-change: transform, opacity;
        background:
          radial-gradient(560px 380px at 28% 20%, hsl(38 60% 66% / 0.09), transparent 70%),
          radial-gradient(640px 420px at 74% 34%, hsl(45 60% 64% / 0.07), transparent 70%),
          radial-gradient(480px 360px at 42% 74%, hsl(24 55% 62% / 0.05), transparent 70%);
        animation: sun-glow-drift 12s ease-in-out infinite alternate;
      }
      @keyframes sun-glow-drift {
        from { transform: translate(0, 0); opacity: 0.75; }
        to { transform: translate(-3%, -4%); opacity: 1; }
      }
      .dark html::before {
        background:
          radial-gradient(720px 460px at 78% 12%, hsl(190 85% 62% / 0.22), transparent 70%),
          radial-gradient(640px 420px at 12% 38%, hsl(262 80% 64% / 0.18), transparent 70%),
          radial-gradient(520px 380px at 58% 82%, hsl(190 85% 58% / 0.12), transparent 70%);
        animation: aurora-drift 18s ease-in-out infinite alternate;
      }
      @keyframes aurora-drift {
        from { transform: translate(0, 0); opacity: 0.7; }
        to { transform: translate(-3%, -4%); opacity: 1; }
      }

      /* ---------- body::before：白天金色光尘 / 夜间发光星空 ---------- */
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background-image:
          radial-gradient(3px 3px at 30% 28%, hsl(38 60% 62% / 0.55), transparent 60%),
          radial-gradient(9px 9px at 30% 28%, hsl(38 60% 64% / 0.17), transparent 100%),
          radial-gradient(2.5px 2.5px at 52% 60%, hsl(28 60% 60% / 0.5), transparent 60%),
          radial-gradient(8px 8px at 52% 60%, hsl(28 60% 62% / 0.16), transparent 100%),
          radial-gradient(3px 3px at 74% 34%, hsl(45 62% 62% / 0.52), transparent 60%),
          radial-gradient(9px 9px at 74% 34%, hsl(45 62% 64% / 0.17), transparent 100%),
          radial-gradient(2px 2px at 40% 82%, hsl(35 58% 58% / 0.48), transparent 60%),
          radial-gradient(7px 7px at 40% 82%, hsl(35 58% 60% / 0.15), transparent 100%),
          radial-gradient(2.5px 2.5px at 88% 66%, hsl(26 60% 60% / 0.5), transparent 60%),
          radial-gradient(8px 8px at 88% 66%, hsl(26 60% 62% / 0.16), transparent 100%),
          radial-gradient(2px 2px at 15% 48%, hsl(42 60% 58% / 0.48), transparent 60%),
          radial-gradient(7px 7px at 15% 48%, hsl(42 60% 60% / 0.15), transparent 100%),
          radial-gradient(3px 3px at 63% 12%, hsl(35 60% 60% / 0.52), transparent 60%),
          radial-gradient(9px 9px at 63% 12%, hsl(35 60% 62% / 0.17), transparent 100%),
          radial-gradient(2px 2px at 82% 88%, hsl(40 60% 58% / 0.48), transparent 60%),
          radial-gradient(8px 8px at 82% 88%, hsl(40 60% 60% / 0.14), transparent 100%),
          radial-gradient(2.5px 2.5px at 22% 8%, hsl(45 62% 60% / 0.5), transparent 60%),
          radial-gradient(8px 8px at 22% 8%, hsl(45 62% 62% / 0.16), transparent 100%),
          radial-gradient(2px 2px at 58% 92%, hsl(35 58% 58% / 0.48), transparent 60%),
          radial-gradient(7px 7px at 58% 92%, hsl(35 58% 60% / 0.14), transparent 100%),
          radial-gradient(2.5px 2.5px at 45% 42%, hsl(38 60% 60% / 0.52), transparent 60%),
          radial-gradient(8px 8px at 45% 42%, hsl(38 60% 62% / 0.17), transparent 100%),
          radial-gradient(2px 2px at 70% 70%, hsl(30 58% 58% / 0.48), transparent 60%),
          radial-gradient(7px 7px at 70% 70%, hsl(30 58% 60% / 0.14), transparent 100%);
        animation: dust-float 14s ease-in-out infinite alternate;
      }
      @keyframes dust-float {
        from { opacity: 0.55; transform: translateY(0); }
        to { opacity: 1; transform: translateY(-20px); }
      }
      .dark body::before {
        background-image:
          radial-gradient(3px 3px at 8% 18%, hsl(0 0% 100% / 1), transparent 60%),
          radial-gradient(9px 9px at 8% 18%, hsl(0 0% 100% / 0.4), transparent 100%),
          radial-gradient(2.5px 2.5px at 16% 52%, hsl(190 90% 88% / 0.95), transparent 60%),
          radial-gradient(8px 8px at 16% 52%, hsl(190 90% 85% / 0.35), transparent 100%),
          radial-gradient(3.5px 3.5px at 24% 10%, hsl(262 95% 92% / 1), transparent 60%),
          radial-gradient(10px 10px at 24% 10%, hsl(262 95% 88% / 0.4), transparent 100%),
          radial-gradient(2.5px 2.5px at 33% 74%, hsl(0 0% 100% / 0.95), transparent 60%),
          radial-gradient(8px 8px at 33% 74%, hsl(0 0% 100% / 0.35), transparent 100%),
          radial-gradient(3px 3px at 42% 30%, hsl(190 90% 90% / 1), transparent 60%),
          radial-gradient(9px 9px at 42% 30%, hsl(190 90% 88% / 0.38), transparent 100%),
          radial-gradient(2px 2px at 50% 86%, hsl(42 100% 92% / 0.9), transparent 60%),
          radial-gradient(7px 7px at 50% 86%, hsl(42 100% 90% / 0.3), transparent 100%),
          radial-gradient(3.5px 3.5px at 59% 16%, hsl(0 0% 100% / 1), transparent 60%),
          radial-gradient(10px 10px at 59% 16%, hsl(0 0% 100% / 0.42), transparent 100%),
          radial-gradient(2.5px 2.5px at 67% 58%, hsl(262 95% 90% / 0.95), transparent 60%),
          radial-gradient(8px 8px at 67% 58%, hsl(262 95% 88% / 0.34), transparent 100%),
          radial-gradient(3px 3px at 76% 36%, hsl(190 90% 88% / 1), transparent 60%),
          radial-gradient(9px 9px at 76% 36%, hsl(190 90% 86% / 0.38), transparent 100%),
          radial-gradient(2px 2px at 84% 68%, hsl(0 0% 100% / 0.9), transparent 60%),
          radial-gradient(7px 7px at 84% 68%, hsl(0 0% 100% / 0.32), transparent 100%),
          radial-gradient(3px 3px at 92% 24%, hsl(42 100% 90% / 0.95), transparent 60%),
          radial-gradient(9px 9px at 92% 24%, hsl(42 100% 88% / 0.35), transparent 100%),
          radial-gradient(2px 2px at 6% 88%, hsl(190 90% 90% / 0.9), transparent 60%),
          radial-gradient(7px 7px at 6% 88%, hsl(190 90% 88% / 0.32), transparent 100%);
        animation: star-twinkle 5s ease-in-out infinite;
      }
      @keyframes star-twinkle {
        0%, 100% { opacity: 0.65; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.05); }
      }

      /* ---------- 白天：双光带扫过（body::after，transform 合成，零重绘） ---------- */
      body::after {
        content: "";
        position: fixed;
        inset: -10%;
        z-index: -1;
        pointer-events: none;
        will-change: transform, opacity;
        background:
          linear-gradient(115deg, transparent 33%, color-mix(in srgb, var(--primary) 8%, transparent) 50%, transparent 66%),
          linear-gradient(115deg, transparent 38%, color-mix(in srgb, var(--accent) 5%, transparent) 50%, transparent 60%);
        background-repeat: no-repeat;
        background-size: 70% 100%, 90% 100%;
        animation: sun-sweep 12s ease-in-out infinite alternate;
      }
      @keyframes sun-sweep {
        0% { transform: translateX(10%); }
        100% { transform: translateX(-10%); }
      }

      /* ---------- 白天：晨雾光带（html::after，缓慢上下漂） ---------- */
      html::after {
        content: "";
        position: fixed;
        inset: -15% 0;
        z-index: -1;
        pointer-events: none;
        will-change: transform, opacity;
        background:
          radial-gradient(1200px 420px at 50% 30%, hsl(48 40% 92% / 0.12), transparent 70%),
          radial-gradient(1000px 360px at 30% 55%, hsl(45 35% 94% / 0.08), transparent 70%);
        animation: morning-haze 16s ease-in-out infinite alternate;
      }
      @keyframes morning-haze {
        from { transform: translateY(-3%); opacity: 0.7; }
        to { transform: translateY(3%); opacity: 1; }
      }

      /* ---------- 白天：太阳 + 慢旋光线（main::after，晨光招牌） ---------- */
      main::after {
        content: "";
        position: fixed;
        top: -160px;
        right: -160px;
        width: 560px;
        height: 560px;
        z-index: -1;
        pointer-events: none;
        border-radius: 999px;
        background:
          radial-gradient(circle, hsl(45 75% 75% / 0.5) 0 70px, hsl(45 75% 78% / 0.22) 150px, transparent 240px),
          repeating-conic-gradient(from 0deg, transparent 0deg, hsl(45 90% 92% / 0.14) 6deg, transparent 14deg);
        filter: blur(2px);
        will-change: transform;
        animation: sun-rays 60s linear infinite;
      }
      @keyframes sun-rays {
        to { transform: rotate(360deg); }
      }

      /* ---------- 夜间：三层彗星（雾化：blur + 透明 + 头亮尾渐隐，2 上扬 + 1 坠落） ---------- */
      .dark body::after {
        top: 28%;
        left: -480px;
        right: auto;
        bottom: auto;
        width: 500px;
        height: 38px;
        border-radius: 999px;
        background:
          radial-gradient(30px 26px at 96% 50%, rgba(255, 255, 255, 0.95) 0 9px, hsl(190 95% 86% / 0.6) 16px, transparent 22px),
          conic-gradient(from -6deg at 0% 50%, hsl(190 95% 90% / 0.4) 0deg 12deg, transparent 12deg 360deg);
        filter: blur(2.5px) drop-shadow(0 0 18px hsl(190 90% 70% / 0.45));
        opacity: 0;
        will-change: transform, opacity;
        animation: comet-a 9s ease-in infinite;
        animation-delay: 2s;
      }
      @keyframes comet-a {
        0%   { transform: translateX(0) rotate(-22deg); opacity: 0; }
        5%   { opacity: 0.8; }
        78%  { transform: translateX(calc(100vw + 500px)) rotate(-22deg); opacity: 0.8; }
        90%  { transform: translateX(calc(100vw + 500px)) rotate(-22deg); opacity: 0; }
        100% { transform: translateX(calc(100vw + 500px)) rotate(-22deg); opacity: 0; }
      }
      html.dark::after {
        inset: auto;
        top: 14%;
        left: -420px;
        width: 440px;
        height: 34px;
        border-radius: 999px;
        background:
          radial-gradient(26px 22px at 96% 50%, rgba(255, 255, 255, 0.95) 0 8px, hsl(262 95% 88% / 0.6) 14px, transparent 19px),
          conic-gradient(from -6deg at 0% 50%, hsl(262 95% 92% / 0.4) 0deg 12deg, transparent 12deg 360deg);
        filter: blur(2.5px) drop-shadow(0 0 16px hsl(262 90% 70% / 0.45));
        opacity: 0;
        will-change: transform, opacity;
        animation: comet-b 11s ease-in infinite;
        animation-delay: 5s;
      }
      @keyframes comet-b {
        0%   { transform: translateX(0) rotate(-16deg); opacity: 0; }
        5%   { opacity: 0.8; }
        78%  { transform: translateX(calc(100vw + 440px)) rotate(-16deg); opacity: 0.8; }
        90%  { transform: translateX(calc(100vw + 440px)) rotate(-16deg); opacity: 0; }
        100% { transform: translateX(calc(100vw + 440px)) rotate(-16deg); opacity: 0; }
      }
      .dark main::before {
        content: "";
        position: fixed;
        top: 55%;
        left: -360px;
        width: 380px;
        height: 30px;
        z-index: -1;
        pointer-events: none;
        border-radius: 999px;
        background:
          radial-gradient(24px 20px at 96% 50%, rgba(255, 255, 255, 0.95) 0 7px, hsl(190 95% 90% / 0.6) 13px, transparent 18px),
          conic-gradient(from -6deg at 0% 50%, hsl(190 95% 94% / 0.4) 0deg 12deg, transparent 12deg 360deg);
        filter: blur(2.5px) drop-shadow(0 0 14px hsl(190 90% 76% / 0.45));
        opacity: 0;
        will-change: transform, opacity;
        animation: comet-c 12s ease-in infinite;
        animation-delay: 8s;
      }
      @keyframes comet-c {
        0%   { transform: translateX(0) rotate(24deg); opacity: 0; }
        5%   { opacity: 0.8; }
        78%  { transform: translateX(calc(100vw + 380px)) rotate(24deg); opacity: 0.8; }
        90%  { transform: translateX(calc(100vw + 380px)) rotate(24deg); opacity: 0; }
        100% { transform: translateX(calc(100vw + 380px)) rotate(24deg); opacity: 0; }
      }
      .dark main::after {
        content: "";
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        border-radius: 0;
        filter: none;
        background-image:
          radial-gradient(2px 2px at 14% 36%, hsl(0 0% 100% / 0.85), transparent 60%),
          radial-gradient(1.5px 1.5px at 27% 8%, hsl(190 90% 88% / 0.8), transparent 60%),
          radial-gradient(2px 2px at 36% 62%, hsl(262 95% 90% / 0.8), transparent 60%),
          radial-gradient(1.5px 1.5px at 48% 24%, hsl(0 0% 100% / 0.75), transparent 60%),
          radial-gradient(2px 2px at 60% 78%, hsl(42 100% 90% / 0.8), transparent 60%),
          radial-gradient(1.5px 1.5px at 71% 44%, hsl(190 90% 88% / 0.75), transparent 60%),
          radial-gradient(2px 2px at 82% 10%, hsl(262 95% 92% / 0.8), transparent 60%),
          radial-gradient(1.5px 1.5px at 93% 58%, hsl(0 0% 100% / 0.7), transparent 60%);
        animation: star-sparkle 3.4s ease-in-out infinite;
        animation-delay: -1.2s;
      }
      @keyframes star-sparkle {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }

      /* ---------- Banner：=光渐变标题 + 氛围光 ---------- */
      [class*="bg-banner-bg"]::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        transform-origin: center;
        background:
          radial-gradient(760px 380px at 72% -18%, color-mix(in srgb, var(--accent-2) 12%, transparent), transparent 70%),
          radial-gradient(680px 360px at -6% 115%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 70%);
        animation: banner-glow 7s ease-in-out infinite;
      }
      @keyframes banner-glow {
        0%, 100% { transform: scale(1); opacity: 0.85; }
        50% { transform: scale(1.06); opacity: 1; }
      }
      .dark [class*="bg-banner-bg"]::before {
        background:
          radial-gradient(820px 440px at 68% -30%, hsl(190 90% 58% / 0.22), transparent 70%),
          radial-gradient(760px 420px at -4% 125%, hsl(262 80% 60% / 0.2), transparent 70%);
      }
      [class*="bg-banner-bg"]:not([class*="text-white"]) h1 {
        background-image: linear-gradient(120deg, var(--primary) 5%, var(--accent) 45%, var(--accent-2) 78%, var(--primary) 100%);
        background-size: 300% auto;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: rise-in 0.55s ease-out both, banner-pan 7s linear 0.55s infinite;
      }
      @keyframes rise-in {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes banner-pan {
        from { background-position: 0% center; }
        to { background-position: 300% center; }
      }

      /* ---------- 导航：hover 扫光 + 激活项常驻渐变下划线 ---------- */
      header nav a { position: relative; }
      header nav a::after {
        content: "";
        position: absolute;
        left: 0.75rem;
        right: 0.75rem;
        bottom: 0.35rem;
        height: 2px;
        border-radius: 1px;
        opacity: 0;
        background: linear-gradient(90deg, var(--primary), var(--accent), var(--accent-2));
        transform: scaleX(0);
        transform-origin: left;
        transition: transform 0.2s ease, opacity 0.2s ease;
      }
      header nav a:hover::after { opacity: 0.7; transform: scaleX(1); }
      header nav a[class*="text-primary"]::after { opacity: 0.75; transform: scaleX(1); }

      /* ---------- 分区标题：渐变下划线（成长感） ---------- */
      main section[class~="container-blog"] h2 { position: relative; }
      main section[class~="container-blog"] h2::after {
        content: "";
        display: block;
        width: 3rem;
        height: 3px;
        margin-top: 0.5rem;
        border-radius: 3px;
        background: linear-gradient(90deg, var(--primary), var(--accent), var(--accent-2));
        background-size: 200% 100%;
        transition: width 0.3s ease;
        animation: underline-flow 6s linear infinite;
      }
      @keyframes underline-flow {
        from { background-position: 0% 0; }
        to { background-position: 200% 0; }
      }
      main section[class~="container-blog"] h2:hover::after { width: 4.75rem; }

      /* ---------- 卡片 hover 上浮（安逸 / 努力） ---------- */
      main [class*="hover:border-primary/40"] {
        transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.3s ease;
      }
      main [class*="hover:border-primary/40"]:hover {
        transform: translateY(-4px);
        border-color: color-mix(in srgb, var(--primary) 55%, var(--accent) 45%);
        box-shadow: var(--shadow-lg);
      }

      /* ---------- 胶囊/标签 hover 微浮 ---------- */
      main [class*="rounded-full"] {
        transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      }
      main [class*="rounded-full"]:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px color-mix(in srgb, var(--primary) 16%, transparent);
      }

      /* ---------- 正文链接 / 代码块 ---------- */
      .mdx-content a { text-decoration-thickness: 2px; }
      .mdx-content a:hover { text-decoration-color: var(--accent); }
      .dark .mdx-content pre {
        border-color: color-mix(in srgb, var(--border) 45%, var(--primary) 55%);
        box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 12%, transparent);
        transition: box-shadow 0.3s ease, border-color 0.3s ease;
      }
      .dark .mdx-content pre:hover {
        box-shadow: 0 0 26px color-mix(in srgb, var(--primary) 16%, transparent);
      }

      /* ---------- 主按钮 hover 渐变扫光 ---------- */
      button[class*="bg-primary"] {
        background-image: linear-gradient(115deg, transparent 30%, color-mix(in srgb, white 18%, transparent) 50%, transparent 70%);
        background-size: 240% 100%;
        background-position: 110% 0;
        transition: background-position 0.5s ease;
      }
      button[class*="bg-primary"]:hover { background-position: -10% 0; }

      /* ---------- 滚动条 / 聚焦 ---------- */
      ::-webkit-scrollbar { width: 10px; height: 10px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--border) 80%, var(--primary) 20%);
        border-radius: 5px;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: color-mix(in srgb, var(--border) 60%, var(--primary) 40%);
      }
      :focus-visible { outline-color: var(--accent); }

      /* ---------- 降低动画偏好 ---------- */
      @media (prefers-reduced-motion: reduce) {
        body, body::before, body::after, html::before, html::after, main::before, main::after,
        [class*="bg-banner-bg"], [class*="bg-banner-bg"]::before, [class*="bg-banner-bg"] h1,
        header nav a::after,
        main section[class~="container-blog"] h2::after,
        button[class*="bg-primary"] {
          animation: none !important;
          transition: none !important;
        }
      }
    `,
  },
];

export function getThemePreset(id: string): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id);
}

/** 把皮肤渲染为 <style> 文本：token 覆盖块 + 专属装饰 CSS */
export function presetToCss(preset: ThemePreset): string {
  const light = Object.entries(preset.light)
    .map(([k, v]) => `${k}: ${v};`)
    .join("\n  ");
  const dark = Object.entries(preset.dark)
    .map(([k, v]) => `${k}: ${v};`)
    .join("\n  ");
  const decor = preset.css ? `\n${preset.css}` : "";
  return `:root {\n  ${light}\n}\n.dark {\n  ${dark}\n}${decor}`;
}