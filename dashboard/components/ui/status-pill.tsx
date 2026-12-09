import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusPillVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-none tracking-[-0.01em] whitespace-nowrap select-none",
  {
    variants: {
      tone: {
        neutral:
          "border-border bg-surface-hover/80 text-foreground-secondary",
        brand:
          "border-brand-border bg-brand-soft text-primary",
        lime:
          "border-brand-lime/30 bg-brand-lime-soft text-brand-lime-foreground",
        success:
          "border-signal-success/25 bg-signal-success/12 text-signal-success",
        warning:
          "border-signal-warning/25 bg-signal-warning/12 text-signal-warning",
        error:
          "border-signal-error/25 bg-signal-error/12 text-signal-error",
        info:
          "border-signal-info/25 bg-signal-info/12 text-signal-info",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

const dotColors: Record<
  NonNullable<VariantProps<typeof statusPillVariants>["tone"]>,
  string
> = {
  neutral: "bg-muted-foreground",
  brand: "bg-primary",
  lime: "bg-brand-lime",
  success: "bg-signal-success",
  warning: "bg-signal-warning",
  error: "bg-signal-error",
  info: "bg-signal-info",
};

export interface StatusPillProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof statusPillVariants> {
  dot?: boolean;
  pulse?: boolean;
}

function StatusPill({
  className,
  tone = "neutral",
  dot = true,
  pulse = false,
  children,
  ...props
}: StatusPillProps) {
  const resolvedTone = tone ?? "neutral";
  return (
    <span
      data-slot="status-pill"
      className={cn(statusPillVariants({ tone: resolvedTone }), className)}
      {...props}
    >
      {dot ? (
        <span className="relative flex size-1.5 shrink-0">
          {pulse ? (
            <span
              className={cn(
                "absolute inline-flex size-full animate-ping rounded-full opacity-60",
                dotColors[resolvedTone],
              )}
            />
          ) : null}
          <span
            className={cn(
              "relative inline-flex size-1.5 rounded-full",
              dotColors[resolvedTone],
            )}
          />
        </span>
      ) : null}
      {children}
    </span>
  );
}

const severityStyles = {
  DEBUG:
    "text-violet-700 bg-violet-500/12 border-violet-500/25 dark:text-violet-300 dark:bg-violet-500/15 dark:border-violet-400/25",
  INFO:
    "text-blue-700 bg-blue-500/12 border-blue-500/25 dark:text-sky-300 dark:bg-sky-500/15 dark:border-sky-400/25",
  WARN:
    "text-amber-700 bg-amber-500/12 border-amber-500/25 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-400/25",
  WARNING:
    "text-amber-700 bg-amber-500/12 border-amber-500/25 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-400/25",
  ERROR:
    "text-red-700 bg-red-500/12 border-red-500/25 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-400/25",
  FATAL:
    "text-red-800 bg-red-500/18 border-red-500/35 dark:text-red-200 dark:bg-red-500/22 dark:border-red-400/35",
  SUCCESS:
    "text-emerald-700 bg-emerald-500/12 border-emerald-500/25 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/25",
  AUDIT:
    "text-indigo-700 bg-indigo-500/12 border-indigo-500/25 dark:text-indigo-300 dark:bg-indigo-500/15 dark:border-indigo-400/25",
  METRIC:
    "text-lime-800 bg-lime-500/15 border-lime-600/25 dark:text-lime-300 dark:bg-lime-400/14 dark:border-lime-400/25",
} as const;

export type LogSeverity = keyof typeof severityStyles;

function SeverityTag({
  level,
  className,
}: {
  level: LogSeverity;
  className?: string;
}) {
  return (
    <span
      data-slot="severity-tag"
      className={cn(
        "inline-flex items-center justify-center rounded-md border px-1.5 py-[2.5px] font-mono text-[10px] font-semibold leading-none tracking-[0.04em] uppercase",
        severityStyles[level],
        className,
      )}
    >
      {level}
    </span>
  );
}

export { StatusPill, SeverityTag, statusPillVariants };
