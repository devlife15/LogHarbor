"use client";

import * as React from "react";
import Image from "next/image";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Layers,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Table2,
  Terminal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  SeverityTag,
  StatusPill,
  type LogSeverity,
} from "@/components/ui/status-pill";
import { Kbd } from "@/components/ui/kbd";
import { Input, SearchInput } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MetricStrip } from "@/components/ui/metric-strip";
import { ProgressBar } from "@/components/ui/progress-bar";
import { CopyBar } from "@/components/ui/copy-bar";
import {
  HairlineTable,
  HairlineTableBody,
  HairlineTableCell,
  HairlineTableEmpty,
  HairlineTableHead,
  HairlineTableHeader,
  HairlineTableRow,
} from "@/components/ui/hairline-table";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SegmentedBar, Sparkline } from "@/components/ui/sparkline";

type KeyFilter = "all" | "active" | "revoked";

const DEMO_KEYS = [
  {
    id: "1",
    prefix: "LH_ac1460d29dc94a...",
    created: "Dec 04, 2026",
    lastUsed: "2m ago",
    status: "active" as const,
    requests: [12, 18, 16, 24, 29, 27, 34],
  },
  {
    id: "2",
    prefix: "LH_8b210fe731a90c...",
    created: "Nov 28, 2026",
    lastUsed: "1h ago",
    status: "active" as const,
    requests: [8, 10, 9, 11, 14, 12, 13],
  },
  {
    id: "3",
    prefix: "LH_4d9e001ca52f11...",
    created: "Nov 14, 2026",
    lastUsed: "Never",
    status: "active" as const,
    requests: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: "4",
    prefix: "LH_1e7c9940ab82d4...",
    created: "Oct 19, 2026",
    lastUsed: "19d ago",
    status: "revoked" as const,
    requests: [22, 19, 14, 6, 0, 0, 0],
  },
];

const DEMO_LOGS: Array<{
  time: string;
  level: LogSeverity;
  service: string;
  message: string;
  latency: string;
}> = [
  {
    time: "01:41:08.214",
    level: "INFO",
    service: "ingest-api",
    message: "event.accepted subject=logs.v1.prod batch_size=1",
    latency: "4.2 ms",
  },
  {
    time: "01:41:08.389",
    level: "WARN",
    service: "worker-ch",
    message: "clickhouse.flush delayed retry=1 queue_depth=142",
    latency: "81.4 ms",
  },
  {
    time: "01:41:09.002",
    level: "ERROR",
    service: "checkout-svc",
    message: "PaymentGatewayTimeoutError: upstream capture exceeded 5000ms",
    latency: "5004 ms",
  },
  {
    time: "01:41:09.118",
    level: "DEBUG",
    service: "auth-guard",
    message: "api_key.cache_hit tier=lru key_id=ac1460d2",
    latency: "0.3 ms",
  },
];

const NAV_SECTIONS = [
  { id: "tokens", label: "Surfaces & Tokens", icon: Layers },
  { id: "controls", label: "Buttons & Inputs", icon: Sliders },
  { id: "telemetry", label: "Status & Metrics", icon: Activity },
  { id: "secrets", label: "Copy Bars", icon: Terminal },
  { id: "tables", label: "Hairline Tables", icon: Table2 },
  { id: "overlays", label: "Dialogs & Menus", icon: Sparkles },
];

export function DesignSystemWorkbench() {
  const [keyFilter, setKeyFilter] = React.useState<KeyFilter>("all");
  const [search, setSearch] = React.useState("");
  const [timeRange, setTimeRange] = React.useState<"15m" | "1h" | "24h" | "7d">(
    "24h",
  );
  const [createOpen, setCreateOpen] = React.useState(false);
  const [revokeTarget, setRevokeTarget] = React.useState<string | null>(null);

  const filteredKeys = DEMO_KEYS.filter((item) => {
    if (keyFilter !== "all" && item.status !== keyFilter) return false;
    if (
      search.trim() &&
      !item.prefix.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="flex min-h-screen w-full bg-canvas p-2 gap-2">
      {/* Outer Rail — Tidewater / Fernway dark chrome */}
      <aside className="hidden w-[228px] shrink-0 flex-col justify-between px-2 py-2 md:flex">
        <div className="space-y-4">
          {/* Workspace Brand */}
          <div className="flex items-center justify-between px-2 py-1">
            <div className="flex items-center gap-2">
              <Image
                src="/logo.svg"
                alt="LogHarbor"
                width={40}
                height={48}
                className="h-5 w-auto"
                priority
              />
              <span className="text-[13px] font-semibold tracking-[-0.02em] text-foreground">
                LogHarbor
              </span>
            </div>
            <Kbd>v1</Kbd>
          </div>

          {/* Search trigger */}
          <button
            type="button"
            onClick={() =>
              toast.info("Command palette", {
                description: "⌘K global search will wire into the app shell.",
              })
            }
            className="flex h-8 w-full cursor-pointer items-center justify-between rounded-md border border-border bg-surface-subtle/80 px-2.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground-secondary"
          >
            <span>Jump to section...</span>
            <Kbd>⌘K</Kbd>
          </button>

          {/* Section links */}
          <nav aria-label="Design system sections" className="space-y-0.5">
            <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-subtle-foreground">
              Workbench
            </p>
            {NAV_SECTIONS.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                className="flex h-7 items-center gap-2 rounded-md px-2 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
              >
                <Icon className="size-3.5 text-muted-foreground" />
                <span>{label}</span>
              </a>
            ))}
          </nav>
        </div>

        {/* Fernway-style bottom usage widget */}
        <div className="space-y-2.5 border-t border-border pt-3 px-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-foreground-secondary">
                Monthly ingestion
              </span>
              <span className="tabular font-mono text-muted-foreground">
                42%
              </span>
            </div>
            <ProgressBar value={42} size="sm" />
            <p className="tabular font-mono text-[10px] text-subtle-foreground">
              1.26 / 3.00 GB · Free plan
            </p>
          </div>
        </div>
      </aside>

      {/* Inset Rounded Panel — Signature Tidewater / Fernway Workspace */}
      <main className="panel-surface flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl">
        {/* Top Breadcrumb Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">LogHarbor</span>
            <ChevronRight className="size-3 text-subtle-foreground" />
            <span className="font-medium text-foreground">Design System</span>
            <StatusPill tone="success" className="ml-2">
              Dark-only · Obsidian Hairline
            </StatusPill>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                toast.success("API key copied to clipboard", {
                  description: "LH_ac1460d29dc94a... is ready to paste.",
                })
              }
            >
              <Bell className="size-3.5" />
              Test toast
            </Button>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="size-3.5" />
                  Create API key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New API key created</DialogTitle>
                  <DialogDescription>
                    Copy and store this key somewhere safe. Because keys are
                    hashed with Argon2id, it cannot be shown again.
                  </DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-3">
                  <CopyBar
                    secret
                    value="LH_ac1460d29dc94a11b82f9d4c0e71a93b_xK9mPq2vR7nL4wT8zB5yF1jH"
                    onCopied={() =>
                      toast.success("Secret key copied", {
                        description:
                          "Store it in your service environment variables.",
                      })
                    }
                  />
                  <div className="flex items-start gap-2 rounded-lg border border-signal-warning/20 bg-signal-warning/8 px-3 py-2 text-[11px] text-signal-warning">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      Never commit this key to Git or expose it in browser code.
                    </span>
                  </div>
                </DialogBody>
                <DialogFooter>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setCreateOpen(false)}
                  >
                    I&apos;ve saved this key
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="mx-auto w-full max-w-5xl space-y-12 px-6 py-8">
          {/* Intro */}
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-[-0.03em] text-foreground">
              Obsidian Hairline System
            </h1>
            <p className="max-w-2xl text-[13px] leading-6 text-foreground-secondary">
              Monochrome charcoal chrome, whisper-thin 1px borders, crisp white
              primary actions, and muted semantic colors reserved strictly for
              observability telemetry and state.
            </p>
          </div>

          {/* 1. Surfaces & Tokens */}
          <Section
            id="tokens"
            title="Surfaces & Semantic Tokens"
            description="Five neutral charcoal elevation steps plus four quiet signal hues."
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {[
                { name: "Canvas", hex: "#0A0A0B", cls: "bg-canvas" },
                { name: "Panel", hex: "#111113", cls: "bg-panel" },
                { name: "Subtle", hex: "#151518", cls: "bg-surface-subtle" },
                {
                  name: "Elevated",
                  hex: "#18181C",
                  cls: "bg-surface-elevated",
                },
                { name: "Hover", hex: "#1E1E23", cls: "bg-surface-hover" },
              ].map((s) => (
                <div
                  key={s.name}
                  className="overflow-hidden rounded-lg border border-border bg-surface-subtle"
                >
                  <div className={`h-14 border-b border-border ${s.cls}`} />
                  <div className="flex items-center justify-between px-2.5 py-2">
                    <span className="text-xs font-medium text-foreground">
                      {s.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {s.hex}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                {
                  name: "Success",
                  usage: "Active · Healthy",
                  dot: "bg-signal-success",
                  hex: "#34D399",
                },
                {
                  name: "Warning",
                  usage: "Warn · Retrying",
                  dot: "bg-signal-warning",
                  hex: "#FBBF24",
                },
                {
                  name: "Error",
                  usage: "Error · Revoked",
                  dot: "bg-signal-error",
                  hex: "#F87171",
                },
                {
                  name: "Info",
                  usage: "Info · Telemetry",
                  dot: "bg-signal-info",
                  hex: "#60A5FA",
                },
              ].map((s) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle/60 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`size-2.5 rounded-full ${s.dot}`} />
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        {s.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {s.usage}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-subtle-foreground">
                    {s.hex}
                  </span>
                </div>
              ))}
            </div>
          </Section>

          {/* 2. Controls */}
          <Section
            id="controls"
            title="Buttons, Inputs & Segmented Controls"
            description="High-contrast solid white primary CTA paired with quiet hairline dark secondary controls."
          >
            <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button>
                  <Plus />
                  Primary CTA
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Revoke key</Button>
                <Button size="sm" variant="outline">
                  Small
                </Button>
                <Button size="xs" variant="outline">
                  Extra small
                </Button>
              </div>

              <div className="h-px bg-border-subtle" />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SegmentedControl
                  value={timeRange}
                  onValueChange={setTimeRange}
                  options={[
                    { value: "15m", label: "15m" },
                    { value: "1h", label: "1h" },
                    { value: "24h", label: "24h" },
                    { value: "7d", label: "7d" },
                  ]}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <SearchInput
                    placeholder="Filter events or keys..."
                    shortcut="/"
                    containerClassName="w-60"
                  />
                  <Input
                    placeholder="Project name..."
                    className="w-44"
                  />
                </div>
              </div>
            </div>
          </Section>

          {/* 3. Status & Telemetry */}
          <Section
            id="telemetry"
            title="Status Pills, Severity & Hairline Metrics"
            description="Zero bulky floating cards — KPIs live inside 1px hairline strips with tabular numbers."
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="success">Active</StatusPill>
              <StatusPill tone="success" pulse>
                Stream connected
              </StatusPill>
              <StatusPill tone="warning">Degraded</StatusPill>
              <StatusPill tone="error">Revoked</StatusPill>
              <StatusPill tone="info">Syncing</StatusPill>
              <StatusPill tone="neutral">Idle</StatusPill>
              <span className="mx-1 h-4 w-px bg-border" />
              <SeverityTag level="DEBUG" />
              <SeverityTag level="INFO" />
              <SeverityTag level="WARN" />
              <SeverityTag level="ERROR" />
              <SeverityTag level="FATAL" />
            </div>

            <MetricStrip
              items={[
                {
                  label: "Active API keys",
                  value: 3,
                  unit: "/ 5",
                  progress: 60,
                  sublabel: "2 slots remaining",
                },
                {
                  label: "Events ingested (24h)",
                  value: "184,920",
                  delta: { text: "+12.4%", tone: "success" },
                  sublabel: "vs prior 24h",
                },
                {
                  label: "Error rate",
                  value: "0.42%",
                  delta: { text: "+0.08%", tone: "warning" },
                  sublabel: "776 errors",
                },
                {
                  label: "Ingest p95 latency",
                  value: 6.4,
                  unit: "ms",
                  delta: { text: "Healthy", tone: "success" },
                  sublabel: "JetStream ack",
                },
              ]}
            />

            <div className="rounded-xl border border-border bg-surface-subtle/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">
                  Volume by severity · last 24h
                </span>
                <span className="tabular font-mono text-[11px] text-muted-foreground">
                  184,920 total
                </span>
              </div>
              <SegmentedBar
                segments={[
                  { label: "INFO", value: 162400, tone: "info" },
                  { label: "DEBUG", value: 18944, tone: "neutral" },
                  { label: "WARN", value: 2800, tone: "warning" },
                  { label: "ERROR", value: 776, tone: "error" },
                ]}
              />
            </div>
          </Section>

          {/* 4. Copy Bars */}
          <Section
            id="secrets"
            title="Copyable Secret & CLI Bars"
            description="uistacks.dev-inspired monospace bars for one-time API key reveals and SDK setup."
          >
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  One-time API key secret (masked by default)
                </span>
                <CopyBar
                  secret
                  value="LH_ac1460d29dc94a11b82f9d4c0e71a93b_xK9mPq2vR7nL4wT8"
                  onCopied={() => toast.success("Copied API key")}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  SDK install command
                </span>
                <CopyBar
                  prefix="$"
                  value="npm install @logharbor/sdk"
                  onCopied={() => toast.success("Copied install command")}
                />
              </div>
            </div>
          </Section>

          {/* 5. Hairline Tables */}
          <Section
            id="tables"
            title="Dense Hairline Tables"
            description="Interactive API keys preview (matching your services/ API contract) and structured log stream rows."
          >
            {/* Interactive Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl
                value={keyFilter}
                onValueChange={setKeyFilter}
                options={[
                  { value: "all", label: "All", count: DEMO_KEYS.length },
                  {
                    value: "active",
                    label: "Active",
                    count: DEMO_KEYS.filter((k) => k.status === "active")
                      .length,
                  },
                  {
                    value: "revoked",
                    label: "Revoked",
                    count: DEMO_KEYS.filter((k) => k.status === "revoked")
                      .length,
                  },
                ]}
              />
              <SearchInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by key prefix..."
                shortcut="/"
                containerClassName="w-56"
              />
            </div>

            {filteredKeys.length > 0 ? (
              <HairlineTable>
                <HairlineTableHeader>
                  <tr>
                    <HairlineTableHead className="w-10 text-subtle-foreground">
                      #
                    </HairlineTableHead>
                    <HairlineTableHead>Key</HairlineTableHead>
                    <HairlineTableHead>7d Activity</HairlineTableHead>
                    <HairlineTableHead>Created</HairlineTableHead>
                    <HairlineTableHead>Last used</HairlineTableHead>
                    <HairlineTableHead>Status</HairlineTableHead>
                    <HairlineTableHead className="w-12 text-right" />
                  </tr>
                </HairlineTableHeader>
                <HairlineTableBody>
                  {filteredKeys.map((item, idx) => (
                    <HairlineTableRow key={item.id}>
                      <HairlineTableCell className="tabular font-mono text-[11px] text-subtle-foreground">
                        {idx + 1}
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-xs text-foreground">
                        <div className="flex items-center gap-2">
                          <KeyRound className="size-3.5 text-muted-foreground" />
                          <span>{item.prefix}</span>
                        </div>
                      </HairlineTableCell>
                      <HairlineTableCell>
                        <Sparkline
                          data={item.requests}
                          tone={
                            item.status === "revoked"
                              ? "neutral"
                              : item.requests[item.requests.length - 1] > 0
                                ? "success"
                                : "neutral"
                          }
                        />
                      </HairlineTableCell>
                      <HairlineTableCell className="tabular font-mono text-xs text-muted-foreground">
                        {item.created}
                      </HairlineTableCell>
                      <HairlineTableCell className="tabular font-mono text-xs text-muted-foreground">
                        {item.lastUsed}
                      </HairlineTableCell>
                      <HairlineTableCell>
                        {item.status === "active" ? (
                          <StatusPill tone="success">Active</StatusPill>
                        ) : (
                          <StatusPill tone="error">Revoked</StatusPill>
                        )}
                      </HairlineTableCell>
                      <HairlineTableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Key actions"
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Key actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onSelect={() =>
                                toast.info("Regenerate triggered", {
                                  description: `Would rotate ${item.prefix}`,
                                })
                              }
                            >
                              <RefreshCw />
                              Regenerate
                              <DropdownMenuShortcut>R</DropdownMenuShortcut>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={item.status === "revoked"}
                              onSelect={() => setRevokeTarget(item.prefix)}
                            >
                              <Trash2 />
                              Revoke key
                              <DropdownMenuShortcut>⌫</DropdownMenuShortcut>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </HairlineTableCell>
                    </HairlineTableRow>
                  ))}
                </HairlineTableBody>
              </HairlineTable>
            ) : (
              <HairlineTableEmpty
                icon={<KeyRound className="size-4" />}
                title="No matching API keys"
                description="Try clearing the search filter or create a new ingestion key."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearch("");
                      setKeyFilter("all");
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            )}

            {/* Structured Log Table Sample */}
            <HairlineTable>
              <HairlineTableHeader>
                <tr>
                  <HairlineTableHead className="w-32">
                    Timestamp
                  </HairlineTableHead>
                  <HairlineTableHead className="w-20">Level</HairlineTableHead>
                  <HairlineTableHead className="w-32">Service</HairlineTableHead>
                  <HairlineTableHead>Message</HairlineTableHead>
                  <HairlineTableHead className="w-24 text-right">
                    Latency
                  </HairlineTableHead>
                </tr>
              </HairlineTableHeader>
              <HairlineTableBody>
                {DEMO_LOGS.map((log) => (
                  <HairlineTableRow key={log.time + log.service}>
                    <HairlineTableCell className="tabular font-mono text-[11px] text-muted-foreground">
                      {log.time}
                    </HairlineTableCell>
                    <HairlineTableCell>
                      <SeverityTag level={log.level} />
                    </HairlineTableCell>
                    <HairlineTableCell className="font-mono text-xs text-foreground-secondary">
                      {log.service}
                    </HairlineTableCell>
                    <HairlineTableCell className="max-w-md truncate font-mono text-xs text-foreground">
                      {log.message}
                    </HairlineTableCell>
                    <HairlineTableCell className="tabular text-right font-mono text-[11px] text-muted-foreground">
                      {log.latency}
                    </HairlineTableCell>
                  </HairlineTableRow>
                ))}
              </HairlineTableBody>
            </HairlineTable>
          </Section>

          {/* 6. Overlays & Feedback */}
          <Section
            id="overlays"
            title="Tooltips, Alerts & Toasts"
            description="Restrained obsidian popovers with sharp elevation and instant feedback."
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm">
                    Hover for tooltip
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="flex items-center gap-2">
                  <span>Quick search</span>
                  <Kbd>⌘K</Kbd>
                </TooltipContent>
              </Tooltip>

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setRevokeTarget("LH_ac1460d29dc94a...")}
              >
                <ShieldAlert />
                Open revoke dialog
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  toast.success("Key regenerated", {
                    description: "Previous cache entries invalidated in Redis.",
                  })
                }
              >
                <CheckCircle2 className="text-signal-success" />
                Success toast
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  toast.error("Rate limit exceeded", {
                    description:
                      "You've reached the max limit of 5 API keys for this account.",
                  })
                }
              >
                <AlertTriangle className="text-signal-error" />
                Error toast
              </Button>
            </div>
          </Section>
        </div>
      </main>

      {/* Revoke Confirmation AlertDialog */}
      <AlertDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>
              Any application sending events with{" "}
              <code className="font-mono text-foreground">{revokeTarget}</code>{" "}
              will immediately receive <code className="font-mono">401</code>{" "}
              responses. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                toast.error("API key revoked", {
                  description: `${revokeTarget} removed from Redis & LRU cache.`,
                });
                setRevokeTarget(null);
              }}
            >
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-4">
      <div className="space-y-0.5">
        <h2 className="text-sm font-semibold tracking-[-0.015em] text-foreground">
          {title}
        </h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
