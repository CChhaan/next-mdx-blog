import { type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "default" | "outline" | "accent" | "muted";

const badgeVariants: Record<BadgeVariant, string> = {
  default: "bg-primary/10 text-primary border-primary/20",
  accent: "bg-accent/10 text-accent border-accent/20",
  outline: "border-border text-muted-foreground",
  muted: "bg-muted text-muted-foreground border-transparent",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}