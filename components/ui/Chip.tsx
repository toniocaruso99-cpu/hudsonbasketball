import type { ComponentProps } from "react";
import { cn } from "./cn";

type ChipProps = Omit<ComponentProps<"button">, "onChange"> & {
  pressed: boolean;
  onPressedChange?: (next: boolean) => void;
};

/** Toggle chip (aria-pressed). */
export function Chip({ pressed, onPressedChange, className, onClick, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={(e) => {
        onClick?.(e);
        onPressedChange?.(!pressed);
      }}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
        pressed
          ? "border-accent bg-accent-soft text-accent-soft-fg"
          : "border-border bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  /** Optional longer label for screen readers / title. */
  title?: string;
  /** Extra classes when selected (e.g. outcome colours). */
  selectedClassName?: string;
}

interface SegmentedProps<T extends string | number> {
  label: string;
  options: SegmentOption<T>[];
  value: T | null;
  onChange: (next: T | null) => void;
  /** Clicking the selected option again clears it. */
  allowDeselect?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/** Segmented control rendered as a group of aria-pressed buttons. */
export function Segmented<T extends string | number>({
  label, options, value, onChange, allowDeselect, size = "md", className,
}: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex flex-wrap rounded-lg border border-border bg-surface-2 p-0.5", className)}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={selected}
            title={o.title}
            onMouseDown={(e) => e.preventDefault() /* keep focus where it was so player keys (Space) keep working */}
            onClick={() => onChange(selected && allowDeselect ? null : o.value)}
            className={cn(
              "rounded-md font-medium transition-colors",
              size === "sm" ? "h-7 min-w-8 px-2 text-xs" : "h-8 min-w-10 px-3 text-sm",
              selected
                ? cn("bg-surface text-fg shadow-sm ring-1 ring-border-strong", o.selectedClassName)
                : "text-fg-muted hover:text-fg",
            )}
          >
            {o.label}
            {o.title && o.title !== o.label ? <span className="sr-only"> ({o.title})</span> : null}
          </button>
        );
      })}
    </div>
  );
}
