import * as React from "react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";

export type MetricAccent =
  | "neutral"
  | "brand"
  | "lime"
  | "success"
  | "warning"
  | "error"
  | "info";

export interface MetricItem {
  label: string;
  value: string | number;
  unit?: string;
  sublabel?: string;
  icon?: React.ReactNode;
  accent?: MetricAccent;
  delta?: {
    text: string;
    tone: "neutral" | "success" | "warning" | "error";
  };
  progress?: number;
}

const deltaPillMap = {
  neutral:
    "border-border bg-surface-hover text-muted-foreground",
  success:
    "border-signal-success/25 bg-signal-success/12 text-signal-success",
  warning:
    "border-signal-warning/25 bg-signal-warning/12 text-signal-warning",
  error:
    "border-signal-error/25 bg-signal-error/12 text-signal-error",
} as const;

const iconBadgeMap: Record<MetricAccent, string> = {
  neutral: "bg-surface-hover text-foreground-secondary border-border",
  brand: "bg-brand-soft text-primary border-brand-border",
  lime: "bg-brand-lime-soft text-brand-lime-foreground border-brand-lime/30",
  success:
    "bg-signal-success/12 text-signal-success border-signal-success/25",
  warning:
    "bg-signal-warning/12 text-signal-warning border-signal-warning/25",
  error: "bg-signal-error/12 text-signal-error border-signal-error/25",
  info: "bg-signal-info/12 text-signal-info border-signal-info/25",
};

const accentProgressTone = {
  neutral: "brand",
  brand: "brand",
  lime: "lime",
  success: "success",
  warning: "warning",
  error: "error",
  info: "info",
} as const;

function MetricStrip({
  items,
  className,
}: {
  items: MetricItem[];
  className?: string;
}) {
  return (
    <div
      data-slot="metric-strip"
      className={cn(
        "grid gap-3",
        items.length === 2 && "sm:grid-cols-2",
        items.length === 3 && "sm:grid-cols-3",
        items.length === 4 && "sm:grid-cols-2 lg:grid-cols-4",
        items.length >= 5 && "sm:grid-cols-2 lg:grid-cols-5",
        className,
      )}
    >
      {items.map((item) => {
        const accent: MetricAccent =
          item.accent ??
          (item.delta?.tone && item.delta.tone !== "neutral"
            ? item.delta.tone
            : "brand");

        return (
          <div
            key={item.label}
            className="kpi-card group flex flex-col justify-between gap-2.5 rounded-xl px-4 py-3.5 transition-colors hover:border-border-strong"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {item.icon ? (
                  <span
                    className={cn(
                      "inline-flex size-6 shrink-0 items-center justify-center rounded-md border [&_svg]:size-3.5",
                      iconBadgeMap[accent],
                    )}
                  >
                    {item.icon}
                  </span>
                ) : null}
                <span className="truncate text-[11.5px] font-medium text-muted-foreground">
                  {item.label}
                </span>
              </div>

              {item.delta ? (
                <span
                  className={cn(
                    "tabular inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none",
                    deltaPillMap[item.delta.tone],
                  )}
                >
                  {item.delta.text}
                </span>
              ) : null}
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="tabular text-[24px] font-semibold leading-none tracking-[-0.03em] text-foreground">
                {item.value}
              </span>
              {item.unit ? (
                <span className="text-sm font-normal text-muted-foreground">
                  {item.unit}
                </span>
              ) : null}
            </div>

            {item.progress !== undefined ? (
              <ProgressBar
                value={item.progress}
                tone={accentProgressTone[accent]}
                className="mt-0.5"
              />
            ) : null}

            {item.sublabel ? (
              <p className="truncate text-[11px] text-muted-foreground">
                {item.sublabel}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export { MetricStrip };
