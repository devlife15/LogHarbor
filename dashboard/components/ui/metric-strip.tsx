import * as React from "react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";

export interface MetricItem {
  label: string;
  value: string | number;
  unit?: string;
  sublabel?: string;
  delta?: {
    text: string;
    tone: "neutral" | "success" | "warning" | "error";
  };
  progress?: number;
}

const deltaToneMap = {
  neutral: "text-muted-foreground",
  success: "text-signal-success",
  warning: "text-signal-warning",
  error: "text-signal-error",
};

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
        "grid divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-surface-subtle/60 sm:divide-x sm:divide-y-0",
        items.length === 2 && "sm:grid-cols-2",
        items.length === 3 && "sm:grid-cols-3",
        items.length === 4 && "sm:grid-cols-2 lg:grid-cols-4",
        items.length >= 5 && "sm:grid-cols-2 lg:grid-cols-5",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col justify-between gap-2 px-4 py-3.5"
        >
          <span className="text-[11px] font-medium text-muted-foreground">
            {item.label}
          </span>

          <div className="flex items-baseline gap-1.5">
            <span className="tabular text-[22px] font-semibold leading-none tracking-[-0.03em] text-foreground">
              {item.value}
            </span>
            {item.unit ? (
              <span className="text-sm font-normal text-muted-foreground">
                {item.unit}
              </span>
            ) : null}
          </div>

          {item.progress !== undefined ? (
            <ProgressBar value={item.progress} className="mt-0.5" />
          ) : null}

          {item.delta || item.sublabel ? (
            <div className="flex items-center gap-2 text-[11px]">
              {item.delta ? (
                <span
                  className={cn(
                    "tabular font-medium",
                    deltaToneMap[item.delta.tone],
                  )}
                >
                  {item.delta.text}
                </span>
              ) : null}
              {item.sublabel ? (
                <span className="truncate text-muted-foreground">
                  {item.sublabel}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export { MetricStrip };
