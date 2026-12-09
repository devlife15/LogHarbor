"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Activity,
  Bell,
  CreditCard,
  KeyRound,
  LayoutGrid,
  Palette,
  Search,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";

interface CommandNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
  disabled?: boolean;
  badge?: string;
}

const COMMAND_ITEMS: Array<{ group: string; items: CommandNavItem[] }> = [
  {
    group: "Observe",
    items: [
      { label: "Overview", href: "/overview", icon: LayoutGrid, shortcut: "G O" },
      {
        label: "Realtime Logs",
        href: "/live-logs",
        icon: Terminal,
        shortcut: "G L",
      },
      {
        label: "Queries",
        href: "/queries",
        icon: Search,
        shortcut: "G Q",
      },
      {
        label: "Issues & Fingerprints",
        href: "/overview#issues",
        icon: ShieldAlert,
        disabled: true,
        badge: "Soon",
      },
    ],
  },
  {
    group: "Manage",
    items: [
      { label: "API Keys", href: "/api-keys", icon: KeyRound, shortcut: "G K" },
      {
        label: "Alert Rules",
        href: "/overview#alerts",
        icon: Bell,
        disabled: true,
        badge: "Soon",
      },
      {
        label: "Billing & Usage",
        href: "/overview#billing",
        icon: CreditCard,
        disabled: true,
        badge: "Soon",
      },
    ],
  },
  {
    group: "Workbench",
    items: [
      {
        label: "Design System",
        href: "/design-system",
        icon: Palette,
        shortcut: "G D",
      },
      {
        label: "Pipeline Status",
        href: "/overview",
        icon: Activity,
      },
    ],
  },
];

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[500px] overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <Command className="flex flex-col bg-transparent text-foreground">
          <div className="flex h-11 items-center gap-2.5 border-b border-border px-3.5">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <Command.Input
              placeholder="Jump to a page or action..."
              className="h-full w-full bg-transparent text-[13px] text-foreground placeholder:text-subtle-foreground outline-none"
            />
            <Kbd>Esc</Kbd>
          </div>

          <Command.List className="max-h-72 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              No matching commands.
            </Command.Empty>

            {COMMAND_ITEMS.map((section) => (
              <Command.Group
                key={section.group}
                heading={section.group}
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-subtle-foreground"
              >
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.label}
                      disabled={item.disabled}
                      onSelect={() => {
                        if (!item.disabled) navigate(item.href);
                      }}
                      className="flex h-8 cursor-pointer items-center justify-between rounded-md px-2 text-xs font-medium text-foreground-secondary outline-none transition-colors data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-40 data-[selected=true]:bg-surface-hover data-[selected=true]:text-foreground"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="size-3.5 text-muted-foreground" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge ? (
                        <span className="font-mono text-[10px] text-subtle-foreground">
                          {item.badge}
                        </span>
                      ) : item.shortcut ? (
                        <Kbd>{item.shortcut}</Kbd>
                      ) : null}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
