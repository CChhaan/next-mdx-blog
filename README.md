# next-mdx-blog

一个**可复用、可定制、开源**的 MDX 个人博客模板。用 Next.js + MDX 构建，支持笔记、总结、作品、说说，以及分类 / 标签 / 归档、评论区（Giscus）与预留的 AI 问答能力。

fork 之后，改一个配置文件就能变成你自己的博客。

## 特性

- **四类内容**：笔记（notes）、总结（summaries）、作品（works）、说说（statuses）
- **MDX + YAML frontmatter**：内容为本地 `.mdx` 文件，正文可写 JSX 组件
- **分类 / 标签**：合并页面 `/labels`，并按 `/category/[name]`、`/tags/[name]` 聚合
- **归档页**：中文日期 + 按「年 → 月」分组，为后续按日期 / 日历检索打底
- **全文搜索**：导航搜索弹窗（`/api/search` 服务端加权检索：标题 / 摘要 / 内容 / 分类 / 标签），占位结果醒目
- **评论区**：Giscus（GitHub Discussions 驱动），可配置开关
- **站点设置弹窗**：右上角齿轮（居中弹窗），改站点名 / 简介 / 导航 / 主题 / 首页 banner，即时预览 + 一键保存（写入 `config/site.settings.json`）
- **主题预设**：墨绿原木 / 暖咖 / 石墨 三套配色（含深浅色），一键切换
- **自定义皮肤**：`src/styles/custom.css` 自由 CSS 层（最高优先级，可写特效 / 动画 / 覆盖变量），清空即回默认
- **详情页**：GitHub 风格排版 + 左侧目录（锚点跳转、滚动高亮）+ 登录态右上角「编辑」按钮
- **本地后台**：口令登录后，在页面上可视化新建 / 编辑 / 删除内容（MDXEditor 富文本）
- **响应式**：手机折叠菜单 + 深浅主题自动切换
- **可定制**：全部样式走 CSS 变量设计令牌，换肤不改组件

## 技术栈

- Next.js（App Router，v16）+ TypeScript
- Tailwind CSS v4 + CSS 变量设计令牌
- next-mdx-remote（MDX 渲染）
- gray-matter / yaml（frontmatter 解析与序列化）
- next-themes（深浅主题）
- @mdxeditor/editor（本地富文本编辑器）

## 快速开始

```bash
npm install
npm run dev
```

打开 http://localhost:3000 即可浏览。

## 添加内容

有两种方式：直接写 `.mdx` 文件，或用内置后台可视化编辑（见下文「后台」）。

在 `content/` 下对应目录新建 `.mdx` 文件即可，无需写代码：

```mdx
---
title: 我的第一篇笔记
date: 2026-08-06
category: 前端
tags: [Next.js, MDX]
summary: 一句话摘要
draft: false
---

正文内容，支持 **Markdown** 与 [MDX](https://mdxjs.com)。
```

| 目录 | 内容 | 路由 |
| --- | --- | --- |
| `content/notes` | 笔记 | `/notes`、`/notes/[slug]` |
| `content/summaries` | 总结 | `/summaries`、`/summaries/[slug]` |
| `content/works` | 作品 | `/works`、`/works/[slug]` |
| `content/statuses` | 说说 | `/statuses`（卡片流）、`/statuses/[slug]`（详情） |

frontmatter 字段：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 标题 |
| `date` | 是 | `YYYY-MM-DD`，用于排序与归档 |
| `category` | 否 | 单一分类 |
| `tags` | 否 | 多个标签 |
| `summary` | 否 | 列表页摘要 |
| `cover` | 否 | 封面图路径（预留） |
| `draft` | 否 | `true` 时隐藏 |

## 定制你的博客

1. **设置面板（推荐）**：博客右上角齿轮 → 输入口令登录后，可改站点名 / 简介 / 导航 / 主题 / 首页 banner，点保存即写入 `config/site.settings.json` 并全站生效。
2. **站点信息（代码层）**：`src/site.config.ts`（站名、作者、简介、导航默认值、社交、Giscus、banner 默认值）。设置文件未显式配置的项回退到这里。
3. **主题预设**：`src/lib/theme-presets.ts` 内置 墨绿原木 / 暖咖 / 石墨；面板里点一下就换（持久化）。也可在 `config/site.settings.json` 直接改 `"themePreset"`。
4. **自定义皮肤（自由 CSS）**：在 `src/styles/custom.css` 写任意 CSS —— 覆盖变量、加特效 / 动画、改任意元素等，优先级最高（最后加载）。不需要就保持空文件 = 默认皮肤；清空文件即可回到默认（`git checkout src/styles/custom.css` 一步还原）。
5. **换主题（手动）**：改 `src/styles/theme.css` 中的 CSS 变量（颜色 / 字体 / 圆角 / 阴影），浅色与深色各一套。
6. **调整阅读排版**：改 `src/styles/markdown.css`（标题、代码、引用、表格等）。
7. **改组件样式**：组件全部使用语义类名（如 `bg-background text-primary`），随 token 自动换肤。

## 后台（口令登录，本地可视化管理）

> 仅在 Node 运行时可用（本地开发 / 自托管）。部署到 Vercel 等只读文件系统的 Serverless 时，写盘与上传不可用，需自行更换存储实现（见下方部署注意事项）。

1. 在 `.env.local` 设置管理口令：`ADMIN_PASSWORD=你的密码`（模板见 `.env.example`）。
2. 启动后访问 `/admin` 登录，进入内容管理：按类型的列表、新建 / 编辑 / 删除。
3. 编辑器在 `/admin/edit`（MDXEditor 富文本），frontmatter 字段（标题、日期、分类、标签、封面、摘要、草稿）+ 正文一体编辑，保存后博客即时更新。

首次运行需连接 `.env.local`：`npm run dev` 前先 `copy .env.example .env.local` 并填入口令。

## 搜索

导航栏的搜索图标会打开**搜索弹窗**：输入即实时请求 `GET /api/search?q=关键词`，服务端按标题（权重最高）、摘要、分类、标签、正文加权检索，结果带类型角标（笔记 / 总结 / 作品 / 说说）。检索逻辑在 `src/lib/search.ts`，可替换为外部搜索引擎。

## 部署到 Vercel（免费）

1. 将本项目推送到 GitHub 仓库。
2. 到 [Vercel](https://vercel.com/new) 用 GitHub 登录并导入该仓库。
3. 保持默认设置，点 Deploy，即可获得免费子域名。

部署前把 `src/site.config.ts` 里的 `url` 改成你的正式域名。

**注意事项**：Vercel Serverless 的文件系统是只读且无持久化的，因此：
- 后台的「写盘 / 删除 / 上传 banner」在 Vercel 上不可用，只适合本地或自托管 Node 服务器。
- 若需在 Vercel 用后台，可把内容改为存 Vercel Postgres / KV / 对象存储，并替换 `src/lib/content-admin.ts` 与 `src/lib/settings.ts` 的读写实现。
- 构建脚本固定为 `next build --webpack`（本项目 Turbopack 有确定性 panic，webpack 构建正常）。

## 评论区（Giscus）

1. 在 GitHub 仓库「Settings → General → Discussions」开启 Discussions。
2. 打开 [giscus.app](https://giscus.app)，选择你的仓库，按引导生成配置。
3. 把 `repo / repoId / category / categoryId` 填入 `src/site.config.ts` 的 `giscus`。

未配置时页面显示占位提示，不影响使用。

## AI 功能（预留）

`app/api/chat` 已就绪，`src/lib/ai/` 预留了 RAG 结构：

- `index.ts`：对外接口，当前返回「功能预留中」
- `retriever.ts`：向量检索占位，未来基于笔记内容做问答

接入方法（预留）：填入模型 key（见 `.env.example`）→ 实现 `retrieveRelevantNotes` 向量检索 → 在 `chatWithNotes` 中组装 prompt 调用模型。

## 目录结构

```text
├─ content/            # 四类 MDX 内容
├─ config/
│  └─ site.settings.json # 站点设置持久化（后台保存到此处）
├─ src/
│  ├─ app/             # 页面与 API 路由（含 /admin、/labels、搜索弹窗）
│  │  └─ api/admin/    # 后台 API（login / settings / content / upload 等）
│  ├─ components/      # 布局、通用组件、设置面板、banner
│  ├─ lib/             # 内容加载、设置、后台、搜索、AI 骨架
│  ├─ styles/          # theme.css（设计令牌）+ markdown.css + editor.css + custom.css（自定义皮肤层）
│  └─ site.config.ts   # 站点集中配置（设置回退默认值）
├─ docs/               # 需求文档与迭代开发文档
└─ .env.example        # 环境变量模板（含 ADMIN_PASSWORD，不含真实密钥）
```

## License

[MIT](./LICENSE)
