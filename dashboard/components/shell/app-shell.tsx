"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronRight,
  CreditCard,
  KeyRound,
  LayoutGrid,
  Moon,
  Palette,
  PanelLeft,
  Search,
  ShieldAlert,
  Sun,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CommandMenu } from "@/components/shell/command-menu";
import { useTheme } from "@/app/providers/theme-provider";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  badge?: string;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Observe",
    items: [
      { label: "Overview", href: "/overview", icon: LayoutGrid },
      { label: "Realtime Logs", href: "/live-logs", icon: Terminal },
      { label: "Queries", href: "/queries", icon: Search },
      {
        label: "Issues",
        href: "/issues",
        icon: ShieldAlert,
        disabled: true,
        badge: "Soon",
      },
    ],
  },
  {
    title: "Manage",
    items: [
      { label: "API Keys", href: "/api-keys", icon: KeyRound },
      {
        label: "Alerts",
        href: "/alerts",
        icon: Bell,
        disabled: true,
        badge: "Soon",
      },
      {
        label: "Billing",
        href: "/billing",
        icon: CreditCard,
        disabled: true,
        badge: "Soon",
      },
    ],
  },
];

export interface AppShellProps {
  section?: string;
  title: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  section = "Workspace",
  title,
  headerActions,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const { theme, setTheme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen w-full gap-2.5 bg-canvas p-2.5">
      {/* Left Navigation Rail */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col justify-between py-1.5 transition-[width] duration-200 md:flex",
          collapsed ? "w-[54px] px-1" : "w-[232px] px-1.5",
        )}
      >
        <div className="space-y-4">
          {/* Brand + Collapse Toggle */}
          <div
            className={cn(
              "flex h-9 items-center",
              collapsed ? "justify-center" : "justify-between px-1.5",
            )}
          >
            {!collapsed ? (
              <Link
                href="/overview"
                className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <Image
                  src="/logo.svg"
                  alt="LogHarbor"
                  width={40}
                  height={48}
                  className="hidden h-5 w-auto dark:block"
                  priority
                />
                <Image
                  src="/logo-light.svg"
                  alt="LogHarbor"
                  width={40}
                  height={48}
                  className="block h-5 w-auto dark:hidden"
                  priority
                />
                <div className="flex flex-col leading-none">
                  <span className="text-[13.5px] font-semibold tracking-[-0.02em] text-foreground">
                    LogHarbor
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-brand-lime" />
                    Console
                  </span>
                </div>
              </Link>
            ) : null}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  onClick={() => setCollapsed((c) => !c)}
                >
                  <PanelLeft className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {collapsed ? "Expand sidebar" : "Collapse sidebar"}
              </TooltipContent>
            </Tooltip>
          </div>

          {/* ⌘K Search Button */}
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Open command menu"
                  onClick={() => setCommandOpen(true)}
                  className="mx-auto flex"
                >
                  <Search className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="flex items-center gap-2">
                <span>Search</span>
                <Kbd>⌘K</Kbd>
              </TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-8 w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-panel/80 px-2.5 text-xs text-muted-foreground shadow-2xs transition-colors hover:border-brand-border hover:text-foreground dark:bg-surface-subtle/80"
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5 text-subtle-foreground" />
                <span>Search</span>
              </span>
              <Kbd>⌘K</Kbd>
            </button>
          )}

          {/* Nav Groups */}
          <nav aria-label="Primary navigation" className="space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                {!collapsed ? (
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground">
                    {group.title}
                  </p>
                ) : null}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;

                  if (item.disabled) {
                    const row = (
                      <div
                        key={item.label}
                        aria-disabled="true"
                        className={cn(
                          "flex h-8 items-center rounded-lg text-xs font-medium text-subtle-foreground/80 select-none",
                          collapsed
                            ? "justify-center px-0"
                            : "justify-between px-2.5",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="size-3.5 shrink-0 opacity-60" />
                          {!collapsed ? <span>{item.label}</span> : null}
                        </span>
                        {!collapsed && item.badge ? (
                          <span className="rounded bg-surface-hover/80 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-subtle-foreground">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                    );

                    return collapsed ? (
                      <Tooltip key={item.label}>
                        <TooltipTrigger asChild>{row}</TooltipTrigger>
                        <TooltipContent side="right">
                          {item.label} (Coming soon)
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      row
                    );
                  }

                  const linkEl = (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex h-8 items-center rounded-lg border text-xs font-medium transition-all duration-150",
                        collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
                        active
                          ? "border-brand-border bg-brand-soft text-primary shadow-2xs dark:text-foreground"
                          : "border-transparent text-foreground-secondary hover:bg-surface-hover hover:text-foreground",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-3.5 shrink-0 transition-colors",
                          active ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      {!collapsed ? (
                        <span className="flex-1 truncate">{item.label}</span>
                      ) : null}
                      {!collapsed && active ? (
                        <span className="size-1.5 rounded-full bg-brand-lime" />
                      ) : null}
                    </Link>
                  );

                  return collapsed ? (
                    <Tooltip key={item.href}>
                      <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                      <TooltipContent side="right">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : (
                    linkEl
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Usage Meter, Theme Toggle & Dev Workbench Link */}
        <div className="space-y-3 border-t border-border pt-3">
          {!collapsed ? (
            <div className="space-y-1.5 rounded-lg border border-border bg-panel/70 p-2.5 dark:bg-surface-subtle/70">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground-secondary">
                  Monthly usage
                </span>
                <span className="tabular font-mono font-medium text-primary">
                  0.0%
                </span>
              </div>
              <ProgressBar value={4} tone="brand" size="sm" />
              <p className="tabular font-mono text-[10px] text-muted-foreground">
                0.00 / 3.00 GB · Free plan
              </p>
            </div>
          ) : null}

          {/* Light / Dark Theme Switcher */}
          {collapsed ? (
            <div className="flex justify-center">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={
                      theme === "dark"
                        ? "Switch to light mode"
                        : "Switch to dark mode"
                    }
                    onClick={toggleTheme}
                  >
                    {theme === "dark" ? (
                      <Sun className="size-3.5 text-brand-lime" />
                    ) : (
                      <Moon className="size-3.5 text-primary" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="px-0.5">
              <div
                role="group"
                aria-label="Theme mode"
                className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-panel/70 p-0.5 dark:bg-surface-subtle/80"
              >
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  aria-pressed={theme === "light"}
                  className={cn(
                    "inline-flex h-6.5 cursor-pointer items-center justify-center gap-1.5 rounded-md text-[11px] font-medium transition-all",
                    theme === "light"
                      ? "bg-brand-soft text-primary shadow-2xs ring-1 ring-brand-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Sun className="size-3" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  aria-pressed={theme === "dark"}
                  className={cn(
                    "inline-flex h-6.5 cursor-pointer items-center justify-center gap-1.5 rounded-md text-[11px] font-medium transition-all",
                    theme === "dark"
                      ? "bg-brand-soft text-foreground shadow-2xs ring-1 ring-brand-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Moon className="size-3 text-brand-lime" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          )}

          <div className={cn(collapsed ? "flex justify-center" : "px-0.5")}>
            <Link
              href="/design-system"
              className={cn(
                "flex h-7 items-center rounded-md text-[11px] font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground",
                collapsed ? "w-8 justify-center" : "gap-2 px-2",
              )}
              title="Design System Workbench"
            >
              <Palette className="size-3.5 shrink-0" />
              {!collapsed ? <span>Design System</span> : null}
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Inset Rounded Panel */}
      <main className="panel-surface flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-border/80 px-5 backdrop-blur-[2px]">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">{section}</span>
            <ChevronRight className="size-3 text-subtle-foreground" />
            <span className="font-semibold text-foreground">{title}</span>
          </div>

          {headerActions ? (
            <div className="flex items-center gap-2">{headerActions}</div>
          ) : null}
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
      </main>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
