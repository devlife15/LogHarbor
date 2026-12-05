import * as React from "react";
import { cn } from "@/lib/utils";

function HairlineTable({
  className,
  children,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="hairline-table-wrapper"
      className="w-full overflow-x-auto rounded-xl border border-border bg-panel"
    >
      <table
        data-slot="hairline-table"
        className={cn("w-full border-collapse text-left text-[13px]", className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

function HairlineTableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="hairline-table-header"
      className={cn(
        "border-b border-border bg-surface-subtle/60 text-[11px] font-medium text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function HairlineTableBody({
  className,
  ...props
}: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="hairline-table-body"
      className={cn("divide-y divide-border-subtle", className)}
      {...props}
    />
  );
}

function HairlineTableRow({
  className,
  ...props
}: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="hairline-table-row"
      className={cn(
        "group/row transition-colors duration-100 hover:bg-surface-hover/70",
        className,
      )}
      {...props}
    />
  );
}

function HairlineTableHead({
  className,
  ...props
}: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="hairline-table-head"
      className={cn(
        "h-9 px-3.5 text-left align-middle font-medium whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function HairlineTableCell({
  className,
  ...props
}: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="hairline-table-cell"
      className={cn(
        "h-10 px-3.5 align-middle whitespace-nowrap text-foreground-secondary group-hover/row:text-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function HairlineTableEmpty({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="hairline-table-empty"
      className={cn(
        "flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle/35 px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-border bg-surface-elevated text-muted-foreground">
          {icon}
        </div>
      ) : null}
      <p className="text-[13px] font-medium text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export {
  HairlineTable,
  HairlineTableHeader,
  HairlineTableBody,
  HairlineTableRow,
  HairlineTableHead,
  HairlineTableCell,
  HairlineTableEmpty,
};
