import Link from "next/link";
import { cn } from "@/lib/utils";
import { encodeSegment } from "@/lib/types";

type CountItem = { name: string; count: number };

export function FilterSidebar({
  categories,
  tags,
  activeCategory,
  activeTag,
}: {
  categories: CountItem[];
  tags: CountItem[];
  activeCategory?: string;
  activeTag?: string;
}) {
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-4">
        {categories.length > 0 && (
          <nav aria-label="分类" className="mb-6 text-sm">
            <p className="mb-2 font-semibold text-muted-foreground">分类</p>
            <ul className="space-y-0.5 border-l border-border">
              {categories.map((c) => {
                const active = c.name === activeCategory;
                return (
                  <li key={c.name}>
                    <Link
                      href={`/category/${encodeSegment(c.name)}`}
                      className={cn(
                        "-ml-px flex items-center justify-between gap-2 border-l-2 py-0.5 pl-3 pr-1 text-[13px] leading-relaxed transition-colors",
                        active
                          ? "border-primary font-medium text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span className="truncate">{c.name}</span>
                      <span
                        className={cn(
                          "shrink-0 text-xs",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      >
                        {c.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {tags.length > 0 && (
          <nav aria-label="标签" className="text-sm">
            <p className="mb-2 font-semibold text-muted-foreground">标签</p>
            <ul className="space-y-0.5">
              {tags.map((t) => {
                const active = t.name === activeTag;
                return (
                  <li key={t.name}>
                    <Link
                      href={`/tags/${encodeSegment(t.name)}`}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[13px] leading-relaxed transition-colors",
                        active
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span className="truncate">#{t.name}</span>
                      <span
                        className={cn(
                          "shrink-0 text-xs",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      >
                        {t.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </aside>
  );
}
