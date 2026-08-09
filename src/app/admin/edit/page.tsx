import { redirect } from "next/navigation";
import {
  CONTENT_TYPES,
  decodeSegment,
  getPost,
  type ContentType,
  type PostFrontmatter,
} from "@/lib/content";
import { isAdmin } from "@/lib/admin";
import { PostEditor } from "@/components/admin/post-editor";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ type?: string; slug?: string }> };

export default async function AdminEditPage({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/");
  const { type, slug } = await searchParams;

  const validType: ContentType =
    type && CONTENT_TYPES.includes(type as ContentType)
      ? (type as ContentType)
      : "notes";

  let initialFrontmatter: PostFrontmatter | undefined;
  let initialContent = "";
  let originalSlug = "";

  if (slug) {
    const decoded = decodeSegment(slug);
    const post = await getPost(validType, decoded);
    if (post) {
      initialFrontmatter = post.frontmatter;
      initialContent = post.content;
      originalSlug = post.slug;
    }
  }

  return (
    <PostEditor
      contentType={validType}
      initialFrontmatter={initialFrontmatter}
      initialContent={initialContent}
      originalSlug={originalSlug}
    />
  );
}