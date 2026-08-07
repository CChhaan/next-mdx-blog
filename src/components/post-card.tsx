import Link from "next/link";
import type { Post } from "@/lib/types";
import { encodeSegment, formatDate } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const TYPE_LABELS = {
  notes: "笔记",
  summaries: "总结",
  works: "作品",
  statuses: "说说",
} as const;

export function postHref(post: Post): string {
  return `/${post.type}/${encodeSegment(post.slug)}`;
}

export function PostCard({ post }: { post: Post }) {
  return (
    <Card className="transition-colors hover:border-primary/40">
      <CardHeader>
        <CardTitle>
          <Link href={postHref(post)} className="hover:text-primary">
            {post.frontmatter.title}
          </Link>
        </CardTitle>
        <CardDescription>
          <time dateTime={post.frontmatter.date}>{formatDate(post.frontmatter.date)}</time>
          <span className="mx-2 text-muted">·</span>
          {TYPE_LABELS[post.type]}
        </CardDescription>
      </CardHeader>
      {post.frontmatter.summary && (
        <CardContent>
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {post.frontmatter.summary}
          </p>
        </CardContent>
      )}
      {(post.frontmatter.category || post.frontmatter.tags?.length) && (
        <CardContent className="flex flex-wrap gap-1.5">
          {post.frontmatter.category && (
            <Badge variant="accent">
              <Link href={`/category/${encodeSegment(post.frontmatter.category)}`}>
                {post.frontmatter.category}
              </Link>
            </Badge>
          )}
          {(post.frontmatter.tags ?? []).map((tag) => (
            <Badge key={tag} variant="muted">
              <Link href={`/tags/${encodeSegment(tag)}`}>#{tag}</Link>
            </Badge>
          ))}
        </CardContent>
      )}
    </Card>
  );
}