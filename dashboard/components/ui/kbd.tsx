import * as React from "react";
import { cn } from "@/lib/utils";

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-border-strong bg-surface-hover/80 px-1 font-mono text-[10px] font-medium leading-none text-muted-foreground select-none",
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
