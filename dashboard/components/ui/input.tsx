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
        "flex h-8 w-full rounded-md border border-border bg-surface-subtle px-2.5 text-[13px] text-foreground placeholder:text-subtle-foreground transition-colors outline-none hover:border-border-strong focus-visible:border-border-strong focus-visible:bg-surface-elevated focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-45",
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
