import type { Post } from "@/lib/content";

export type RetrievedNote = {
  post: Post;
  score: number;
};

export async function retrieveRelevantNotes(
  _query: string,
  _limit = 5
): Promise<RetrievedNote[]> {
  return [];
}

export function buildContext(_notes: RetrievedNote[]): string {
  return "";
}

export async function indexPosts(_posts: Post[]): Promise<void> {}