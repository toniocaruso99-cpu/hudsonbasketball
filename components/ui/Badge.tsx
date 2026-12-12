import type { ComponentProps } from "react";
import { cn } from "./cn";

export type BadgeTone = "neutral" | "accent" | "ok" | "bad" | "warn";

const tones: Record<BadgeTone, string> = {
  neutral: "border-border bg-surface-2 text-fg-muted",
  accent: "border-transparent bg-accent-soft text-accent-soft-fg",
  ok: "border-ok-border bg-ok-bg text-ok-fg",
  bad: "border-bad-border bg-bad-bg text-bad-fg",
  warn: "border-warn-border bg-warn-bg text-warn-fg",
};

type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone };

export function Badge({ tone = "neutral", className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
