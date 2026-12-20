export default function Loading() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4"
      role="status"
      aria-live="polite"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-muted border-t-primary" />
      <p className="text-sm text-muted-foreground">页面加载中…</p>
    </div>
  );
}
