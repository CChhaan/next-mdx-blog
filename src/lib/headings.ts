/*
 * headings.ts —— 文章标题工具
 * =====================================================
 * 1) extractHeadings   ：从 Markdown 源码抽目录（服务端，供侧栏渲染）
 * 2) rehypeHeadingIds  ：渲染时给标题节点加上 GitHub 风格锚点 id
 * 两者共用同一套 slug 规则，保证目录锚点与真实标题 id 一致。
 */

export type TocItem = { level: number; text: string; id: string };

/** GitHub 风格 slug：小写、保留中日文字母数字、空白与标点折成连字符 */
export function slugifyHeading(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    // 只保留：字母、数字、组合字符、点（·）、连字符；其余标点去掉
    .replace(/[^\p{L}\p{N}\p{M}·-]+/gu, "-")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** 从 Markdown 源码抽取 h2–h4 目录项（与 rehypeHeadingIds 规则一致） */
export function extractHeadings(markdown: string): TocItem[] {
  const seen = new Map<string, number>();
  const lines = markdown.split("\n");
  const items: TocItem[] = [];
  // /^(#{1,6})\s+(.+?)\s*#*\s*$/gm —— 开头井号 + 空格 + 标题文字
  for (const line of lines) {
    if (!/^#{1,6}\s/.test(line)) continue;
    const hashes = /^#+/.exec(line)![0].length;
    if (hashes < 2 || hashes > 4) continue;
    const text = line
      .replace(/^#{1,6}\s*/, "")
      .replace(/\s*#+\s*$/, "")
      .replace(/[*_`]/g, "")
      .trim();
    if (!text) continue;
    const id = uniqueId(slugifyHeading(text), seen);
    items.push({ level: hashes, text, id });
  }
  return items;
}

/** 同一文档内对相同标题去重（GitHub slugger 行为：追加 -1/-2…） */
function uniqueId(slug: string, seen: Map<string, number>): string {
  const count = (seen.get(slug) ?? 0) + 1;
  seen.set(slug, count);
  return count === 1 ? slug : `${slug}-${count - 1}`;
}

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

/** 遍历 hast 树给标题节点设置可跳转的 id（顺序与 extractHeadings 一致） */
export function rehypeHeadingIds() {
  const seen = new Map<string, number>();
  return (tree: HastNode) => {
    visit(tree);
  };
  function visit(node: HastNode) {
    if (
      node.type === "element" &&
      node.tagName &&
      /^h[1-6]$/.test(node.tagName)
    ) {
      const text = nodeText(node);
      const level = Number(node.tagName[1]);
      if (level >= 2 && level <= 4 && text) {
        node.properties = node.properties ?? {};
        node.properties.id = uniqueId(slugifyHeading(text), seen);
      }
    }
    for (const child of node.children ?? []) visit(child);
  }
}

function nodeText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  if (node.children) return node.children.map(nodeText).join("");
  return "";
}