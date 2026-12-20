import { notFound } from "next/navigation";
import { CONTENT_TYPES, getPosts, type ContentType } from "@/lib/content";
import { isAdmin } from "@/lib/admin";
import { postHref } from "@/components/post-card";
import { AdminList, type AdminRow } from "@/components/admin/admin-list";

export async function generateStaticParams() {
  return CONTENT_TYPES.map((type) => ({ type }));
}

export default async function AdminTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  if (!(await isAdmin())) notFound();
  if (!CONTENT_TYPES.includes(type as ContentType)) notFound();

  const t = type as ContentType;
  const posts = await getPosts(t);
  const rows: AdminRow[] = posts.map((p) => ({
    slug: p.slug,
    title: p.frontmatter.title ?? "无标题",
    date: p.frontmatter.date ? String(p.frontmatter.date).slice(0, 10) : "",
    category: p.frontmatter.category ?? "",
    draft: Boolean(p.frontmatter.draft),
    href: postHref(p),
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <AdminList type={type} posts={rows} />
    </div>
  );
}
