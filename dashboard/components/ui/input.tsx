import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/kbd";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-8 w-full rounded-lg border border-border bg-panel px-2.5 text-[13px] text-foreground placeholder:text-subtle-foreground transition-colors outline-none hover:border-border-strong focus-visible:border-brand-border focus-visible:ring-2 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-surface-subtle dark:focus-visible:bg-surface-elevated",
        className,
      )}
      {...props}
    />
  );
}

export interface SearchInputProps extends React.ComponentProps<"input"> {
  shortcut?: string;
  containerClassName?: string;
}

function SearchInput({
  className,
  containerClassName,
  shortcut,
  placeholder = "Search...",
  ...props
}: SearchInputProps) {
  return (
    <div
      className={cn(
        "relative flex items-center",
        containerClassName,
      )}
    >
      <Search
        className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        placeholder={placeholder}
        className={cn(
          "pl-8",
          shortcut ? "pr-9" : "pr-2.5",
          className,
        )}
        {...props}
      />
      {shortcut ? (
        <span className="pointer-events-none absolute right-2 flex items-center">
          <Kbd>{shortcut}</Kbd>
        </span>
      ) : null}
    </div>
  );
}

export { Input, SearchInput };
