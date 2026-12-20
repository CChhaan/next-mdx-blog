export type NavItem = { href: string; label: string };

export type SocialLink = {
  name: string;
  href: string;
  icon: "github" | "mail" | "twitter" | "rss";
};

/**
 * 站点集中配置
 * =====================================================
 * fork 本模板后，只需要修改这个文件，即可把它变成自己的博客：
 *   - name / author / bio ：站点身份信息
 *   - nav ：顶部导航（可自由增删）
 *   - socials ：社交链接
 *   - giscus ：评论区配置（上线时在 giscus.app 生成后填入）
 */
export const siteConfig = {
  /** 站点名称（显示在导航栏与页脚） */
  name: "My Blog",
  /** 作者名（显示在首页与文章页脚） */
  author: "Someone",
  /** 一句话简介（显示在首页 hero 区） */
  bio: "记录笔记、总结、作品，以及一些碎碎念。",
  /** 站点 URL（上线后填，如 https://xxx.vercel.app） */
  url: "https://next-mdx-blog-gold.vercel.app",

  /** 顶部导航。href 会出现在 URL 中，请使用合法路径 */
  nav: [
    { href: "/", label: "首页" },
    { href: "/notes", label: "笔记" },
    { href: "/summaries", label: "总结" },
    { href: "/works", label: "作品" },
    { href: "/statuses", label: "说说" },
    { href: "/labels", label: "标签·分类" },
    { href: "/archive", label: "归档" },
    { href: "/practice", label: "练习" },
    { href: "/knowledge", label: "知识点" },
  ] satisfies NavItem[],

  /** 社交链接 */
  socials: [] as SocialLink[],

  /**
   * Giscus 评论区配置。
   * 未配置（全部留空）时，详情页显示占位提示，不影响使用。
   * 配置方法见 README「评论区」章节。
   */
  giscus: { repo: "", repoId: "", category: "", categoryId: "", lang: "zh-CN" },

  /** 每类内容在列表页的展示标题与描述（可自定义） */
  sections: {
    notes: { title: "笔记", description: "技术学习、经验记录。" },
    summaries: { title: "总结", description: "阶段性总结与回顾。" },
    works: { title: "作品", description: "我做过的作品集合。" },
    statuses: { title: "说说 · 碎碎念", description: "短小的日常随想。" },
  },
};

export type SiteConfig = typeof siteConfig;
