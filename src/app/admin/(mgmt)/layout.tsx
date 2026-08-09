import { getPosts, type ContentType } from "@/lib/content";
import { TYPE_LABELS } from "@/components/post-card";
import { SideTabNav } from "@/components/tab-nav";

const ADMIN_TABS: ContentType[] = ["notes", "summaries", "works", "statuses"];

export default async function AdminMgmtLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notes, summaries, works, statuses] = await Promise.all([
    getPosts("notes"),
    getPosts("summaries"),
    getPosts("works"),
    getPosts("statuses"),
  ]);
  const items = ADMIN_TABS.map((type) => ({
    href: `/admin/${type}`,
    label: TYPE_LABELS[type],
    count:
      type === "notes"
        ? notes.length
        : type === "summaries"
          ? summaries.length
          : type === "works"
            ? works.length
            : statuses.length,
  }));

  return (
    <div className="container-blog flex items-start gap-0 py-6">
      <div className="flex w-full flex-col gap-6 md:flex-row">
        <SideTabNav items={items} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}