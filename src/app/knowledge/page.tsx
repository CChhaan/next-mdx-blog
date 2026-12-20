export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { listSplitStatus } from "@/lib/points-db";
import { KnowledgeClient } from "@/components/knowledge/knowledge-client";

export const metadata: Metadata = { title: "知识点拆分" };

export default async function KnowledgePage() {
  if (!(await isAdmin())) {
    redirect("/");
  }
  const statuses = await listSplitStatus();
  return <KnowledgeClient initialStatuses={statuses} />;
}
