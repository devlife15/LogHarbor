import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusPillVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none tracking-[-0.01em] whitespace-nowrap select-none",
  {
    variants: {
      tone: {
        neutral:
          "border-border bg-white/[0.04] text-foreground-secondary",
        success:
          "border-signal-success/20 bg-signal-success/10 text-signal-success",
        warning:
          "border-signal-warning/20 bg-signal-warning/10 text-signal-warning",
        error:
          "border-signal-error/20 bg-signal-error/10 text-signal-error",
        info:
          "border-signal-info/20 bg-signal-info/10 text-signal-info",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

const dotColors: Record<NonNullable<VariantProps<typeof statusPillVariants>["tone"]>, string> = {
  neutral: "bg-muted-foreground",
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
  DEBUG: "text-purple-300/90 bg-purple-500/10 border-purple-400/20",
  INFO: "text-signal-info bg-signal-info/10 border-signal-info/20",
  WARN: "text-signal-warning bg-signal-warning/10 border-signal-warning/20",
  WARNING: "text-signal-warning bg-signal-warning/10 border-signal-warning/20",
  ERROR: "text-signal-error bg-signal-error/10 border-signal-error/20",
  FATAL: "text-red-300 bg-red-500/18 border-red-400/30",
  SUCCESS: "text-signal-success bg-signal-success/10 border-signal-success/20",
  AUDIT: "text-emerald-300 bg-emerald-500/10 border-emerald-400/20",
  METRIC: "text-cyan-300 bg-cyan-500/10 border-cyan-400/20",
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
        "inline-flex items-center justify-center rounded border px-1.5 py-[2px] font-mono text-[10px] font-medium leading-none tracking-[0.04em] uppercase",
        severityStyles[level],
        className,
      )}
    >
      {level}
    </span>
  );
}

export { StatusPill, SeverityTag, statusPillVariants };
