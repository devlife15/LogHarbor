"use client";

import * as React from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  Clipboard,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, useUser } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/shell/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import {
  SeverityTag,
  StatusPill,
  type LogSeverity,
} from "@/components/ui/status-pill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MetricStrip } from "@/components/ui/metric-strip";
import { SegmentedBar, type BreakdownSegment } from "@/components/ui/sparkline";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type RangePreset = "15m" | "1h" | "24h" | "7d" | "20d";
type InspectorTab = "formatted" | "raw";

interface QueryFilters {
  type?: string;
  env?: string;
  appName?: string;
  search?: string;
  range: RangePreset;
  limit: number;
}

interface RawLogRecord {
  keyId?: string;
  userId?: string;
  type?: string;
  message?: string;
  appName?: string;
  environment?: string;
  importance?: number | string | null;
  subsystem?: string | null;
  service?: string | null;
  operation?: string | null;
  track?: string | Record<string, unknown> | null;
  security?: string | Record<string, unknown> | null;
  metrics?: string | Record<string, unknown> | null;
  timestamp?: string | number;
  ingested_at?: string | number;
}

interface LogsQueryResponse {
  cached?: boolean;
  fallback?: boolean;
  count: number;
  totalCount: number;
  from?: number;
  to?: number;
  logs: RawLogRecord[];
}

interface NormalizedRow {
  id: string;
  timeShort: string;
  timeExact: string;
  levelLower: string;
  severityTag: LogSeverity;
  appName: string;
  service: string | null;
  environment: string;
  importance: string | null;
  subsystem: string | null;
  operation: string | null;
  keyId: string | null;
  message: string;
  track: unknown;
  security: unknown;
  metrics: unknown;
  raw: RawLogRecord;
}

const QUERY_EXAMPLES = [
  "type:error",
  "env:development",
  "appName:testapp AND search:wrong",
  "type:warning",
];

const TIME_SHORT_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const TIME_EXACT_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const IMPORTANCE_LABELS: Record<number, string> = {
  4: "critical",
  3: "high",
  2: "medium",
  1: "low",
};

function toSeverityTag(raw?: string): LogSeverity {
  const upper = (raw ?? "INFO").toUpperCase();
  if (upper === "WARNING") return "WARN";
  if (
    upper === "DEBUG" ||
    upper === "INFO" ||
    upper === "WARN" ||
    upper === "ERROR" ||
    upper === "FATAL" ||
    upper === "SUCCESS" ||
    upper === "AUDIT" ||
    upper === "METRIC"
  ) {
    return upper;
  }
  return "INFO";
}

function normalizeTimestampMs(raw?: string | number): number {
  if (typeof raw === "number" && !Number.isNaN(raw)) {
    return raw > 1e12 ? raw : raw * 1000;
  }
  if (typeof raw === "string" && raw.trim()) {
    const isoLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(raw)
      ? `${raw.replace(" ", "T")}Z`
      : raw;
    const parsed = Date.parse(isoLike);
    if (!Number.isNaN(parsed)) return parsed;
    const num = Number(raw);
    if (!Number.isNaN(num)) return num > 1e12 ? num : num * 1000;
  }
  return Date.now();
}

function safeParseJson(val: unknown): unknown {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

function normalizeRow(raw: RawLogRecord, index: number): NormalizedRow {
  const tsMs = normalizeTimestampMs(raw.timestamp);
  const date = new Date(tsMs);
  const importance =
    typeof raw.importance === "number"
      ? (IMPORTANCE_LABELS[raw.importance] ?? String(raw.importance))
      : raw.importance
        ? String(raw.importance)
        : null;

  return {
    id: `${tsMs}-${raw.keyId ?? "k"}-${index}`,
    timeShort: TIME_SHORT_FMT.format(date),
    timeExact: TIME_EXACT_FMT.format(date),
    levelLower: String(raw.type ?? "info").toLowerCase(),
    severityTag: toSeverityTag(raw.type),
    appName: raw.appName || "—",
    service: raw.service ?? null,
    environment: raw.environment || "—",
    importance,
    subsystem: raw.subsystem ?? null,
    operation: raw.operation ?? null,
    keyId: raw.keyId ?? null,
    message: raw.message ?? "",
    track: safeParseJson(raw.track),
    security: safeParseJson(raw.security),
    metrics: safeParseJson(raw.metrics),
    raw,
  };
}

/**
 * Parses structured queries like:
 *   "type:error AND appName:testapp AND search:timeout env:development"
 * Also supports synonyms (level -> type, message -> search, app -> appName)
 * and bare free-text words as `search`.
 */
function parseQueryInput(input: string): Omit<QueryFilters, "range" | "limit"> {
  const out: Omit<QueryFilters, "range" | "limit"> = {};
  const trimmed = input.trim();
  if (!trimmed) return out;

  const freeText: string[] = [];
  const parts = trimmed.split(/\s+AND\s+|\s+/i);

  for (const part of parts) {
    if (!part) continue;
    const colonIdx = part.indexOf(":");
    if (colonIdx === -1) {
      freeText.push(part);
      continue;
    }

    const rawKey = part.slice(0, colonIdx).trim().toLowerCase();
    const val = part.slice(colonIdx + 1).trim();
    if (!rawKey || !val) continue;

    if (rawKey === "type" || rawKey === "level") out.type = val;
    else if (rawKey === "env" || rawKey === "environment") out.env = val;
    else if (rawKey === "app" || rawKey === "appname" || rawKey === "service") {
      out.appName = val;
    } else if (rawKey === "search" || rawKey === "message") {
      out.search = val;
    }
  }

  if (!out.search && freeText.length > 0) {
    out.search = freeText.join(" ");
  }

  return out;
}

export default function QueriesPage() {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();

  const [queryText, setQueryText] = React.useState("");
  const [range, setRange] = React.useState<RangePreset>("24h");
  const [appliedFilters, setAppliedFilters] = React.useState<QueryFilters>({
    range: "24h",
    limit: 200,
  });

  const [selected, setSelected] = React.useState<NormalizedRow | null>(null);
  const [inspectorTab, setInspectorTab] =
    React.useState<InspectorTab>("formatted");
  const [copiedJson, setCopiedJson] = React.useState(false);

  const { data, isLoading, isFetching, error, refetch } =
    useQuery<LogsQueryResponse>({
      queryKey: ["logs-query", appliedFilters],
      queryFn: async () => {
        const token = await getToken();
        const params = new URLSearchParams();
        params.set("limit", String(appliedFilters.limit));
        params.set("range", appliedFilters.range);
        if (appliedFilters.type) params.set("type", appliedFilters.type);
        if (appliedFilters.env) params.set("env", appliedFilters.env);
        if (appliedFilters.appName) {
          params.set("appName", appliedFilters.appName);
        }
        if (appliedFilters.search) params.set("search", appliedFilters.search);

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SERVER_URI}/logs?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(text || `Query failed (${res.status})`);
        }
        return (await res.json()) as LogsQueryResponse;
      },
      enabled: isLoaded && isSignedIn,
    });

  const rows = React.useMemo(
    () => (data?.logs ?? []).map((r, idx) => normalizeRow(r, idx)),
    [data],
  );

  const stats = React.useMemo(() => {
    let errors = 0;
    let warnings = 0;
    let info = 0;
    let success = 0;
    let metric = 0;
    let audit = 0;
    let debug = 0;
    for (const r of rows) {
      if (r.levelLower === "error" || r.levelLower === "fatal") errors += 1;
      else if (r.levelLower === "warning" || r.levelLower === "warn") {
        warnings += 1;
      } else if (r.levelLower === "info") info += 1;
      else if (r.levelLower === "success") success += 1;
      else if (r.levelLower === "metric") metric += 1;
      else if (r.levelLower === "audit") audit += 1;
      else if (r.levelLower === "debug") debug += 1;
    }

    const segments: BreakdownSegment[] = [
      { label: "Error", value: errors, tone: "error" as const },
      { label: "Warning", value: warnings, tone: "warning" as const },
      { label: "Info", value: info, tone: "info" as const },
      { label: "Success", value: success, tone: "success" as const },
      { label: "Metric", value: metric, tone: "lime" as const },
      { label: "Audit", value: audit, tone: "brand" as const },
      { label: "Debug", value: debug, tone: "neutral" as const },
    ].filter((segment) => segment.value > 0);

    return {
      matched: rows.length,
      total24h: data?.totalCount ?? 0,
      errors,
      warnings,
      segments,
    };
  }, [rows, data?.totalCount]);

  const executeQuery = (text = queryText, nextRange = range) => {
    const parsed = parseQueryInput(text);
    setAppliedFilters({
      ...parsed,
      range: nextRange,
      limit: 200,
    });
  };

  const handleRangeChange = (nextRange: RangePreset) => {
    setRange(nextRange);
    executeQuery(queryText, nextRange);
  };

  const handleClear = () => {
    setQueryText("");
    setAppliedFilters({
      range,
      limit: 200,
    });
  };

  const handleCopyJson = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(selected.raw, null, 2),
      );
      setCopiedJson(true);
      toast.success("Log JSON copied");
      window.setTimeout(() => setCopiedJson(false), 1600);
    } catch {}
  };

  const activeFilterPills = [
    appliedFilters.type ? `type:${appliedFilters.type}` : null,
    appliedFilters.env ? `env:${appliedFilters.env}` : null,
    appliedFilters.appName ? `appName:${appliedFilters.appName}` : null,
    appliedFilters.search ? `search:${appliedFilters.search}` : null,
  ].filter(Boolean) as string[];

  return (
    <AppShell
      section="Observe"
      title="Queries"
      headerActions={
        <>
          <SegmentedControl
            size="sm"
            value={range}
            onValueChange={handleRangeChange}
            options={[
              { value: "15m", label: "15m" },
              { value: "1h", label: "1h" },
              { value: "24h", label: "24h" },
              { value: "7d", label: "7d" },
              { value: "20d", label: "20d" },
            ]}
          />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Re-run query"
                onClick={() => void refetch()}
                disabled={isFetching}
              >
                <RefreshCw className={isFetching ? "animate-spin" : undefined} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Re-run ClickHouse query</TooltipContent>
          </Tooltip>
        </>
      }
    >
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* Heading */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-[-0.025em] text-foreground">
              Queries
            </h1>
            <p className="text-xs text-muted-foreground">
              Search and filter historical events stored in ClickHouse using
              structured tokens or free text.
            </p>
          </div>
          {data?.cached ? (
            <StatusPill tone="info" dot={false}>
              Cached hit
            </StatusPill>
          ) : null}
        </div>

        {/* Elevated KPI Cards */}
        <MetricStrip
          items={[
            {
              label: "Matched rows",
              value: stats.matched.toLocaleString("en-US"),
              sublabel: `Window: last ${appliedFilters.range}`,
              icon: <Search />,
              accent: "brand",
            },
            {
              label: "Events (24h)",
              value: stats.total24h.toLocaleString("en-US"),
              sublabel: "Total project volume",
              icon: <Database />,
              accent: "lime",
            },
            {
              label: "Errors in results",
              value: stats.errors.toLocaleString("en-US"),
              icon: <AlertOctagon />,
              accent: stats.errors > 0 ? "error" : "success",
              delta:
                stats.errors > 0
                  ? { text: "Needs review", tone: "error" }
                  : { text: "Clean", tone: "success" },
            },
            {
              label: "Warnings in results",
              value: stats.warnings.toLocaleString("en-US"),
              icon: <Activity />,
              accent: stats.warnings > 0 ? "warning" : "info",
              delta:
                stats.warnings > 0
                  ? { text: "Elevated", tone: "warning" }
                  : { text: "Nominal", tone: "neutral" },
            },
          ]}
        />

        {/* Structured Query Bar */}
        <div className="kpi-card space-y-3 rounded-xl p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex min-w-[240px] flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") executeQuery();
                }}
                placeholder="type:error AND appName:testapp AND search:timeout"
                className="pl-8 pr-14 font-mono text-xs"
              />
              <span className="pointer-events-none absolute right-2">
                <Kbd>Enter</Kbd>
              </span>
            </div>

            <Button
              size="sm"
              onClick={() => executeQuery()}
              disabled={isFetching}
            >
              {isFetching ? <Loader2 className="animate-spin" /> : <Play />}
              Run Query
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={!queryText && activeFilterPills.length === 0}
            >
              <XCircle />
              Clear
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-muted-foreground">Examples:</span>
            {QUERY_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setQueryText(example);
                  executeQuery(example);
                }}
                className="cursor-pointer rounded-md border border-border bg-panel px-2 py-0.5 font-mono text-[11px] text-foreground-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-foreground"
              >
                {example}
              </button>
            ))}

            {activeFilterPills.length > 0 ? (
              <>
                <span className="mx-1 h-3.5 w-px bg-border" />
                <span className="text-muted-foreground">Active:</span>
                {activeFilterPills.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-md border border-brand-border bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary"
                  >
                    {pill}
                  </span>
                ))}
              </>
            ) : null}
          </div>

          {stats.segments.length > 0 ? (
            <div className="border-t border-border-subtle pt-3">
              <SegmentedBar segments={stats.segments} />
            </div>
          ) : null}
        </div>

        {/* Results Table / Loading / Error / Empty */}
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-signal-error/25 bg-signal-error/10 px-4 py-3 text-xs text-signal-error">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">Query execution failed</p>
              <p className="mt-0.5 font-mono text-[11px] opacity-90">
                {error instanceof Error ? error.message : String(error)}
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex min-h-56 items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle/35 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            <span>Querying ClickHouse…</span>
          </div>
        ) : rows.length === 0 ? (
          <HairlineTableEmpty
            icon={<Search className="size-4" />}
            title="No logs matched your query"
            description="Try widening the time window (e.g. 7d or 20d) or clearing your filter tokens."
            action={
              <Button size="sm" variant="outline" onClick={handleClear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="relative">
            {isFetching ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-canvas/50 backdrop-blur-[1px]">
                <div className="elevated-surface flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-foreground-secondary">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Running query…</span>
                </div>
              </div>
            ) : null}

            <div className="max-h-[58vh] overflow-y-auto rounded-xl border border-border bg-panel">
              <HairlineTable className="rounded-none border-0">
                <HairlineTableHeader className="sticky top-0 z-10 bg-surface-subtle backdrop-blur-sm">
                  <tr>
                    <HairlineTableHead className="w-10 text-subtle-foreground">
                      #
                    </HairlineTableHead>
                    <HairlineTableHead className="w-36">
                      Timestamp
                    </HairlineTableHead>
                    <HairlineTableHead className="w-24">Type</HairlineTableHead>
                    <HairlineTableHead className="w-32">App</HairlineTableHead>
                    <HairlineTableHead className="w-28">
                      Service
                    </HairlineTableHead>
                    <HairlineTableHead className="w-28">Env</HairlineTableHead>
                    <HairlineTableHead>Message</HairlineTableHead>
                  </tr>
                </HairlineTableHeader>
                <HairlineTableBody>
                  {rows.map((row, idx) => {
                    const isSelected = selected?.id === row.id;
                    return (
                      <HairlineTableRow
                        key={row.id}
                        onClick={() => {
                          setSelected(row);
                          setInspectorTab("formatted");
                        }}
                        className={
                          isSelected
                            ? "cursor-pointer bg-surface-elevated"
                            : "cursor-pointer"
                        }
                      >
                        <HairlineTableCell className="tabular font-mono text-[11px] text-subtle-foreground">
                          {idx + 1}
                        </HairlineTableCell>
                        <HairlineTableCell className="tabular font-mono text-[11px] text-muted-foreground">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span>{row.timeShort}</span>
                            </TooltipTrigger>
                            <TooltipContent>{row.timeExact}</TooltipContent>
                          </Tooltip>
                        </HairlineTableCell>
                        <HairlineTableCell>
                          <SeverityTag level={row.severityTag} />
                        </HairlineTableCell>
                        <HairlineTableCell className="font-mono text-xs text-foreground-secondary">
                          {row.appName}
                        </HairlineTableCell>
                        <HairlineTableCell className="font-mono text-xs text-muted-foreground">
                          {row.service ?? "—"}
                        </HairlineTableCell>
                        <HairlineTableCell className="font-mono text-[11px] text-muted-foreground">
                          {row.environment}
                        </HairlineTableCell>
                        <HairlineTableCell className="max-w-lg truncate font-mono text-xs text-foreground">
                          {row.message || "—"}
                        </HairlineTableCell>
                      </HairlineTableRow>
                    );
                  })}
                </HairlineTableBody>
              </HairlineTable>
            </div>
          </div>
        )}
      </div>

      {/* Right-Side Event Inspector Drawer */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setSelected(null)}
        >
          <aside
            className="elevated-surface fixed top-2 right-2 bottom-2 flex w-full max-w-[440px] flex-col rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <SeverityTag level={selected.severityTag} />
                <h2 className="text-xs font-semibold text-foreground">
                  Log Details
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => void handleCopyJson()}
                >
                  {copiedJson ? (
                    <Check className="text-signal-success" />
                  ) : (
                    <Clipboard />
                  )}
                  {copiedJson ? "Copied" : "Copy JSON"}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close details"
                  onClick={() => setSelected(null)}
                >
                  <X />
                </Button>
              </div>
            </div>

            <div className="border-b border-border px-4 py-2.5">
              <SegmentedControl
                size="sm"
                value={inspectorTab}
                onValueChange={setInspectorTab}
                options={[
                  { value: "formatted", label: "Formatted" },
                  { value: "raw", label: "Raw JSON" },
                ]}
              />
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {inspectorTab === "formatted" ? (
                <>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Message
                    </p>
                    <div className="rounded-lg border border-border bg-surface-subtle p-3 font-mono text-xs leading-5 text-foreground break-words">
                      {selected.message || "—"}
                    </div>
                  </div>

                  <div className="divide-y divide-border-subtle rounded-lg border border-border bg-surface-subtle/50 text-xs">
                    <DetailRow
                      label="Timestamp"
                      value={selected.timeExact}
                      mono
                    />
                    <DetailRow label="App" value={selected.appName} mono />
                    <DetailRow
                      label="Service"
                      value={selected.service ?? "—"}
                      mono
                    />
                    <DetailRow
                      label="Environment"
                      value={selected.environment}
                      mono
                    />
                    <DetailRow
                      label="Importance"
                      value={selected.importance ?? "—"}
                      mono
                    />
                    {selected.subsystem ? (
                      <DetailRow
                        label="Subsystem"
                        value={selected.subsystem}
                        mono
                      />
                    ) : null}
                    {selected.operation ? (
                      <DetailRow
                        label="Operation"
                        value={selected.operation}
                        mono
                      />
                    ) : null}
                    {selected.keyId ? (
                      <DetailRow label="Key ID" value={selected.keyId} mono />
                    ) : null}
                  </div>

                  {selected.track ? (
                    <JsonBlock title="Track" value={selected.track} />
                  ) : null}
                  {selected.security ? (
                    <JsonBlock title="Security" value={selected.security} />
                  ) : null}
                  {selected.metrics ? (
                    <JsonBlock title="Metrics" value={selected.metrics} />
                  ) : null}
                </>
              ) : (
                <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-[11px] leading-5 text-foreground-secondary">
                  {JSON.stringify(selected.raw, null, 2)}
                </pre>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </AppShell>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          mono
            ? "tabular truncate font-mono text-foreground"
            : "truncate text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground">{title}</p>
      <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-[11px] leading-5 text-foreground-secondary">
        {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
