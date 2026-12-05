"use client";

import * as React from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CopyBarProps {
  value: string;
  prefix?: string;
  secret?: boolean;
  onCopied?: () => void;
  className?: string;
}

function CopyBar({
  value,
  prefix,
  secret = false,
  onCopied,
  className,
}: CopyBarProps) {
  const [copied, setCopied] = React.useState(false);
  const [revealed, setRevealed] = React.useState(!secret);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  const displayValue = revealed
    ? value
    : `${value.slice(0, Math.min(12, value.length))}${"•".repeat(20)}`;

  return (
    <div
      data-slot="copy-bar"
      className={cn(
        "flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 font-mono text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
        {prefix ? (
          <span className="shrink-0 text-subtle-foreground select-none">
            {prefix}
          </span>
        ) : null}
        <code className="truncate text-foreground/90">{displayValue}</code>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {secret ? (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? "Hide secret" : "Reveal secret"}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            {revealed ? (
              <EyeOff className="size-3.5" />
            ) : (
              <Eye className="size-3.5" />
            )}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy to clipboard"
          className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          {copied ? (
            <Check className="size-3.5 text-signal-success" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

export { CopyBar };
