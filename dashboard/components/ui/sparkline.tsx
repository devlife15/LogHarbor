import * as React from "react";
import { cn } from "@/lib/utils";

const strokeByTone = {
  neutral: "var(--muted-foreground)",
  brand: "var(--primary)",
  lime: "var(--brand-lime)",
  success: "var(--signal-success)",
  warning: "var(--signal-warning)",
  error: "var(--signal-error)",
  info: "var(--signal-info)",
} as const;

export function Sparkline({
  data,
  tone = "brand",
  width = 56,
  height = 18,
  className,
}: {
  data: number[];
  tone?: keyof typeof strokeByTone;
  width?: number;
  height?: number;
  className?: string;
}) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 2;

  const points = data.map((value, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y =
      height - pad - ((value - min) / range) * (height - pad * 2);
    return { x, y };
  });

  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const last = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", className)}
    >
      <path
        d={d}
        stroke={strokeByTone[tone]}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.9}
      />
      <circle cx={last.x} cy={last.y} r="2" fill={strokeByTone[tone]} />
    </svg>
  );
}

export interface BreakdownSegment {
  label: string;
  value: number;
  tone: keyof typeof strokeByTone;
}

const segmentBg = {
  neutral: "bg-subtle-foreground/45",
  brand: "bg-primary",
  lime: "bg-brand-lime",
  success: "bg-signal-success",
  warning: "bg-signal-warning",
  error: "bg-signal-error",
  info: "bg-signal-info",
} as const;

export function SegmentedBar({
  segments,
  className,
}: {
  segments: BreakdownSegment[];
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex h-2 w-full gap-[3px] overflow-hidden rounded-full bg-border-subtle">
        {segments.map((segment) => (
          <div
            key={segment.label}
            className={cn(
              "h-full first:rounded-l-full last:rounded-r-full transition-all duration-300",
              segmentBg[segment.tone],
            )}
            style={{ width: `${(segment.value / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px]">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-1.5">
            <span
              className={cn("size-2 rounded-full", segmentBg[segment.tone])}
            />
            <span className="text-muted-foreground">{segment.label}</span>
            <span className="tabular font-mono font-medium text-foreground">
              {segment.value.toLocaleString("en-US")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
