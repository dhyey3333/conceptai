"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

// One button family: solid cobalt for the main action, a white sheet for the rest.
// Every button steps on hover and presses on click (motion-reduce keeps them still).
const VARIANTS: Record<Variant, string> = {
  // Disabled stays neutral grey: a faded cobalt would read as lavender.
  primary:
    "bg-accent text-white hover:bg-accent-strong shadow-[0_1px_0_rgb(11_12_14/0.08)] disabled:bg-surface-3 disabled:text-subtle disabled:shadow-none disabled:opacity-100",
  secondary: "bg-surface text-fg border border-line-strong hover:border-fg/30 hover:bg-surface-2",
  ghost: "text-muted hover:text-fg hover:bg-fg/[0.06]",
  danger: "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/15",
};
const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-5 text-[15px] gap-2 rounded-[10px]",
  icon: "h-9 w-9 rounded-lg",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }
>(function Button({ variant = "secondary", size = "md", loading, className, children, disabled, ...rest }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-medium transition duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transform-none",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle size={16} className="animate-spin" /> : null}
      {children}
    </button>
  );
});

export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} className={cn("animate-spin text-accent-strong", className)} />;
}

/** A toggle for one option among a few, used where options can be combined (e.g. marks). */
export function Chip({
  active,
  onClick,
  children,
  title,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-8 rounded-lg border px-3 text-[13px] transition active:scale-[0.97] motion-reduce:transform-none",
        active ? "border-fg bg-surface font-medium text-fg shadow-[inset_0_0_0_1px_var(--color-fg)]" : "border-line-strong bg-surface text-muted hover:border-fg/30 hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

/** One choice out of a few, drawn as a single control with its options side by side. */
export function Segmented<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: ReactNode; title?: string }[];
  label: string;
}) {
  return (
    // On a phone the options sit in an even grid (four as 2×2) instead of wrapping one stray option onto its own row.
    <div
      role="radiogroup"
      aria-label={label}
      style={{ "--n": items.length === 4 ? 2 : items.length } as React.CSSProperties}
      className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-0.5 rounded-[10px] bg-surface-3/70 p-0.5 sm:inline-flex sm:max-w-full sm:flex-wrap"
    >
      {items.map((it) => {
        const on = value === it.value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={it.title}
            onClick={() => onChange(it.value)}
            className={cn(
              "h-9 truncate whitespace-nowrap rounded-lg px-3 text-[13px] transition active:scale-[0.97] motion-reduce:transform-none sm:h-8",
              on ? "bg-surface font-medium text-fg shadow-[0_1px_2px_rgb(11_12_14/0.12),0_0_0_1px_rgb(11_12_14/0.06)]" : "text-muted hover:text-fg",
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string; icon?: ReactNode; badge?: ReactNode }[];
}) {
  return (
    <div role="tablist" className="flex gap-0.5 rounded-[10px] bg-surface-3/70 p-0.5">
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] transition",
            value === it.value ? "bg-surface font-medium text-fg shadow-[0_1px_2px_rgb(11_12_14/0.12),0_0_0_1px_rgb(11_12_14/0.06)]" : "text-muted hover:text-fg",
          )}
        >
          {it.icon}
          {it.label}
          {it.badge}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-muted">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-accent" : "bg-fg/20")}
      >
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
      {label}
    </label>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{children}</kbd>;
}

/** The mark: three lines of writing, each shorter than the last, like an outline on the board. */
export function Logo({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={cn("shrink-0 text-fg", className)} fill="currentColor">
      <rect x="2" y="2.5" width="20" height="5.5" rx="2.75" />
      <rect x="2" y="9.25" width="14" height="5.5" rx="2.75" className="text-accent" fill="currentColor" />
      <rect x="2" y="16" width="8" height="5.5" rx="2.75" />
    </svg>
  );
}
