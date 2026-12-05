import * as React from "react";
import { cn } from "@/lib/utils";

const toneFill = {
  default: "bg-foreground/80",
  success: "bg-signal-success",
  warning: "bg-signal-warning",
  error: "bg-signal-error",
  info: "bg-signal-info",
} as const;

export interface ProgressBarProps extends React.ComponentProps<"div"> {
  value: number;
  tone?: keyof typeof toneFill;
  size?: "xs" | "sm";
}

function ProgressBar({
  value,
  tone = "default",
  size = "sm",
  className,
  ...props
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      data-slot="progress-bar"
      className={cn(
        "w-full overflow-hidden rounded-full bg-white/[0.08]",
        size === "xs" ? "h-[2px]" : "h-[3px]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300 ease-out",
          toneFill[tone],
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export { ProgressBar };
