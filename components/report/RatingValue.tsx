import { cn } from "@/components/ui";

/** A 1-5 average, coloured: under 2.5 bad, under 3.5 so-so, else good. */
export function RatingValue({ v }: { v: number | null }) {
  if (v === null) return <span className="text-fg-muted">–</span>;
  return <span className={cn("font-semibold tabular-nums", v < 2.5 ? "text-bad-fg" : v < 3.5 ? "text-warn-fg" : "text-ok-fg")}>{v.toFixed(1)}</span>;
}
