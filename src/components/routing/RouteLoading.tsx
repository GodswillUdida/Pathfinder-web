type RouteLoadingVariant = "content" | "community" | "player";

const variants: Record<RouteLoadingVariant, string> = {
  content: "max-w-6xl",
  community: "max-w-5xl",
  player: "max-w-[1600px]",
};

export function RouteLoading({
  variant = "content",
  label = "Loading page",
}: {
  variant?: RouteLoadingVariant;
  label?: string;
}) {
  return (
    <div
      className={`mx-auto w-full ${variants[variant]} animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-8`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="h-3 w-28 rounded bg-muted" />
      <div className="h-8 w-2/3 max-w-xl rounded-lg bg-muted" />
      <div className="h-4 w-full max-w-2xl rounded bg-muted" />
      {variant === "player" ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="aspect-video rounded-2xl bg-muted" />
          <div className="space-y-3">
            <div className="h-16 rounded-xl bg-muted" />
            <div className="h-16 rounded-xl bg-muted" />
            <div className="h-16 rounded-xl bg-muted" />
          </div>
        </div>
      ) : (
        <div className={variant === "community" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "space-y-4"}>
          <div className="h-36 rounded-2xl bg-muted" />
          <div className="h-36 rounded-2xl bg-muted" />
          {variant === "community" ? <div className="h-36 rounded-2xl bg-muted" /> : null}
        </div>
      )}
      <span className="sr-only">{label}…</span>
    </div>
  );
}
