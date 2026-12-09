"use client";

import * as React from "react";
import {
  AlertTriangle,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, useUser } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/shell/app-shell";
import { formatExactTimestamp, formatRelativeTime } from "@/lib/time";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { StatusPill } from "@/components/ui/status-pill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MetricStrip } from "@/components/ui/metric-strip";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type ApiKeyRecord = {
  id: string;
  prefix: string;
  created_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
};

type KeyRow = {
  id: string;
  prefix: string;
  createdAt: string | null;
  createdRelative: string;
  createdExact: string;
  lastUsedAt: string | null;
  lastUsedRelative: string;
  lastUsedExact: string;
  status: "Active" | "Revoked";
};

type KeyFilter = "all" | "active" | "revoked";
const MAX_ACTIVE_KEYS = 5;

function toKeyRow(record: ApiKeyRecord): KeyRow {
  return {
    id: record.id,
    prefix: record.prefix,
    createdAt: record.created_at,
    createdRelative: formatRelativeTime(record.created_at),
    createdExact: formatExactTimestamp(record.created_at),
    lastUsedAt: record.last_used_at,
    lastUsedRelative: formatRelativeTime(record.last_used_at, "Not used yet"),
    lastUsedExact: formatExactTimestamp(record.last_used_at, "Not used yet"),
    status: record.revoked_at ? "Revoked" : "Active",
  };
}

export default function ApiKeysPage() {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<KeyFilter>("all");
  const [search, setSearch] = React.useState("");

  // Dialog states
  const [revealOpen, setRevealOpen] = React.useState(false);
  const [revokeTarget, setRevokeTarget] = React.useState<KeyRow | null>(null);
  const [generatedSecret, setGeneratedSecret] = React.useState<string | null>(
    null,
  );

  // Mutation loading states
  const [isCreating, setIsCreating] = React.useState(false);
  const [isRevoking, setIsRevoking] = React.useState(false);

  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: keys = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery<ApiKeyRecord[], Error, KeyRow[]>({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const token = await getToken();
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api-keys`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error(`Failed to fetch API keys (${response.status})`);
      }
      const data = (await response.json()) as ApiKeyRecord[];
      return Array.isArray(data) ? data : [];
    },
    select: (records) => records.map(toKeyRow),
    enabled: isLoaded && isSignedIn,
  });

  const selected = React.useMemo(
    () => (selectedId ? (keys.find((k) => k.id === selectedId) ?? null) : null),
    [keys, selectedId],
  );

  const activeCount = React.useMemo(
    () => keys.filter((k) => k.status === "Active").length,
    [keys],
  );
  const revokedCount = React.useMemo(
    () => keys.filter((k) => k.status === "Revoked").length,
    [keys],
  );
  const limitReached = activeCount >= MAX_ACTIVE_KEYS;

  const lastGeneratedAgo = React.useMemo(() => {
    const timestamps = keys
      .map((k) => (k.createdAt ? Date.parse(k.createdAt) : Number.NaN))
      .filter((t) => !Number.isNaN(t));
    if (timestamps.length === 0) return "—";
    return formatRelativeTime(Math.max(...timestamps));
  }, [keys]);

  const createKey = async () => {
    setIsCreating(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api-keys`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (!res.ok) {
        toast.error("Failed to create API key");
        return;
      }
      const { key } = (await res.json()) as { key: string };
      setGeneratedSecret(key);
      setRevealOpen(true);

      await queryClient.invalidateQueries({
        queryKey: ["api-keys"],
      });
    } catch {
      toast.error("Could not reach API keys endpoint");
    } finally {
      setIsCreating(false);
    }
  };

  const canRevoke = (row: KeyRow): { ok: boolean; reason?: string } => {
    if (row.status === "Revoked") {
      return { ok: false, reason: "Key is already revoked" };
    }
    if (activeCount <= 1 && row.status === "Active") {
      return { ok: false, reason: "Cannot revoke the only active API key" };
    }
    return { ok: true };
  };

  const requestRevoke = (row: KeyRow) => {
    const check = canRevoke(row);
    if (!check.ok) {
      if (check.reason) toast.error(check.reason);
      return;
    }
    setRevokeTarget(row);
  };

  const confirmRevoke = async () => {
    if (!revokeTarget) return;
    setIsRevoking(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api-keys/${revokeTarget.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (!res.ok) {
        toast.error("Failed to revoke API key");
        return;
      }

      await queryClient.invalidateQueries({
        queryKey: ["api-keys"],
      });
      toast.success("API key revoked", {
        description: `${revokeTarget.prefix} can no longer authenticate requests.`,
      });
      setRevokeTarget(null);
    } catch {
      toast.error("Could not reach revoke endpoint");
    } finally {
      setIsRevoking(false);
    }
  };

  const filteredKeys = React.useMemo(() => {
    return keys.filter((k) => {
      if (filter === "active" && k.status !== "Active") return false;
      if (filter === "revoked" && k.status !== "Revoked") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          k.prefix.toLowerCase().includes(q) || k.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [keys, filter, search]);

  return (
    <AppShell
      section="Manage"
      title="API Keys"
      headerActions={
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Refresh API keys"
                onClick={() => void refetch()}
                disabled={isFetching}
              >
                <RefreshCw
                  className={isFetching ? "animate-spin" : undefined}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Refresh keys</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Button
                  size="sm"
                  onClick={() => void createKey()}
                  disabled={limitReached || isCreating}
                >
                  {isCreating ? <Loader2 className="animate-spin" /> : <Plus />}
                  {isCreating ? "Creating…" : "Generate New Key"}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {limitReached
                ? `Limit reached: ${MAX_ACTIVE_KEYS} active keys per user`
                : "Create a new ingestion API key"}
            </TooltipContent>
          </Tooltip>
        </>
      }
    >
      <div className="space-y-5 mx-auto w-full max-w-5xl">
        {/* Page Heading */}
        <div className="space-y-1">
          <h1 className="font-semibold text-foreground text-lg tracking-tight">
            API Keys
          </h1>
          <p className="text-muted-foreground text-xs">
            Authenticate instrumented applications when sending structured logs
            and error events to LogHarbor.
          </p>
        </div>

        {/* Elevated KPI Cards */}
        <MetricStrip
          items={[
            {
              label: "Active keys",
              value: activeCount,
              unit: `/ ${MAX_ACTIVE_KEYS}`,
              icon: <KeyRound />,
              accent: limitReached ? "warning" : "brand",
              progress: (activeCount / MAX_ACTIVE_KEYS) * 100,
              sublabel: limitReached
                ? "Quota reached"
                : `${MAX_ACTIVE_KEYS - activeCount} slots available`,
            },
            {
              label: "Revoked keys",
              value: revokedCount,
              icon: <ShieldOff />,
              accent: revokedCount > 0 ? "error" : "neutral",
              sublabel: "Immediately invalidated",
            },
            {
              label: "Last generated",
              value: lastGeneratedAgo,
              icon: <Clock />,
              accent: "lime",
              sublabel:
                keys.length > 0 ? `${keys.length} total keys` : "No keys yet",
            },
          ]}
        />

        {/* Compact Security Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-soft/60 px-3.5 py-2.5 text-xs text-foreground-secondary">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <p className="leading-5">
            <span className="font-medium text-foreground">Key security:</span>{" "}
            Treat API keys like passwords — never commit them to version control
            or expose them in browser code. Secret keys are shown once upon
            creation and hashed at rest.
          </p>
        </div>

        {/* Toolbar: Segmented Filter + Search */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <SegmentedControl
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: "All", count: keys.length },
              { value: "active", label: "Active", count: activeCount },
              { value: "revoked", label: "Revoked", count: revokedCount },
            ]}
          />

          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter keys..."
            shortcut="/"
            containerClassName="w-56"
          />
        </div>

        {/* Hairline Table / Loading / Empty State */}
        {keys.length === 0 ? (
          isLoading ? (
            <div className="flex justify-center items-center gap-2 bg-surface-subtle/35 border border-border rounded-xl min-h-52 text-muted-foreground text-xs">
              <Loader2 className="size-3.5 animate-spin" />
              <span>Loading API keys…</span>
            </div>
          ) : (
            <HairlineTableEmpty
              icon={<KeyRound className="size-4" />}
              title="No API keys yet"
              description="Generate an API key to authenticate your SDK and start ingesting events into LogHarbor."
              action={
                <Button
                  size="sm"
                  onClick={() => void createKey()}
                  disabled={isCreating}
                >
                  {isCreating ? <Loader2 className="animate-spin" /> : <Plus />}
                  Generate New Key
                </Button>
              }
            />
          )
        ) : filteredKeys.length === 0 ? (
          <HairlineTableEmpty
            icon={<KeyRound className="size-4" />}
            title="No matching API keys"
            description="Adjust your status filter or search query to see other keys."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFilter("all");
                  setSearch("");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="relative">
            {isFetching ? (
              <div className="z-10 absolute inset-0 flex justify-center items-center bg-canvas/50 backdrop-blur-[1px] rounded-xl">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-foreground-secondary text-xs elevated-surface">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Refreshing…</span>
                </div>
              </div>
            ) : null}

            <HairlineTable>
              <HairlineTableHeader>
                <tr>
                  <HairlineTableHead className="w-10 text-subtle-foreground">
                    #
                  </HairlineTableHead>
                  <HairlineTableHead>Key</HairlineTableHead>
                  <HairlineTableHead>Created</HairlineTableHead>
                  <HairlineTableHead>Last Used</HairlineTableHead>
                  <HairlineTableHead>Status</HairlineTableHead>
                  <HairlineTableHead className="w-24 text-right">
                    Actions
                  </HairlineTableHead>
                </tr>
              </HairlineTableHeader>
              <HairlineTableBody>
                {filteredKeys.map((k, idx) => {
                  const revokeCheck = canRevoke(k);
                  return (
                    <HairlineTableRow
                      key={k.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(k.id)}
                    >
                      <HairlineTableCell className="font-mono text-[11px] text-subtle-foreground tabular">
                        {idx + 1}
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-foreground text-xs">
                        <div className="flex items-center gap-2">
                          <KeyRound className="size-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{k.prefix}</span>
                        </div>
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-muted-foreground text-xs tabular">
                        {k.createdAt ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-default">
                                {k.createdRelative}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>{k.createdExact}</TooltipContent>
                          </Tooltip>
                        ) : (
                          k.createdRelative
                        )}
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-muted-foreground text-xs tabular">
                        {k.lastUsedAt ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-default">
                                {k.lastUsedRelative}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>{k.lastUsedExact}</TooltipContent>
                          </Tooltip>
                        ) : (
                          k.lastUsedRelative
                        )}
                      </HairlineTableCell>
                      <HairlineTableCell>
                        {k.status === "Active" ? (
                          <StatusPill tone="success">Active</StatusPill>
                        ) : (
                          <StatusPill tone="error">Revoked</StatusPill>
                        )}
                      </HairlineTableCell>
                      <HairlineTableCell className="text-right">
                        {k.status !== "Revoked" ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-flex">
                                <Button
                                  variant="destructive"
                                  size="xs"
                                  disabled={!revokeCheck.ok}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    requestRevoke(k);
                                  }}
                                >
                                  <Trash2 />
                                  Revoke
                                </Button>
                              </span>
                            </TooltipTrigger>
                            {!revokeCheck.ok && revokeCheck.reason ? (
                              <TooltipContent>
                                {revokeCheck.reason}
                              </TooltipContent>
                            ) : null}
                          </Tooltip>
                        ) : (
                          <span className="font-mono text-[11px] text-subtle-foreground">
                            —
                          </span>
                        )}
                      </HairlineTableCell>
                    </HairlineTableRow>
                  );
                })}
              </HairlineTableBody>
            </HairlineTable>
          </div>
        )}
      </div>

      {/* Right-Side Key Detail Inspector Drawer */}
      {selected ? (
        <div
          className="z-50 fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setSelectedId(null)}
        >
          <aside
            className="top-2 right-2 bottom-2 fixed flex flex-col rounded-xl w-full max-w-[380px] elevated-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-4 border-border border-b h-12 shrink-0">
              <div className="flex items-center gap-2">
                <KeyRound className="size-3.5 text-muted-foreground" />
                <h2 className="font-semibold text-foreground text-xs">
                  API Key Details
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Close details"
                onClick={() => setSelectedId(null)}
              >
                <X />
              </Button>
            </div>

            <div className="flex-1 space-y-5 p-4 overflow-y-auto">
              <div className="space-y-1">
                <p className="font-mono font-medium text-foreground text-sm break-all">
                  {selected.prefix}
                </p>
                <div className="pt-1">
                  {selected.status === "Active" ? (
                    <StatusPill tone="success">Active</StatusPill>
                  ) : (
                    <StatusPill tone="error">Revoked</StatusPill>
                  )}
                </div>
              </div>

              <div className="bg-surface-subtle/50 border border-border divide-border-subtle rounded-lg divide-y text-xs">
                <DetailRow label="Key ID" value={selected.id} mono />
                <DetailRow label="Created" value={selected.createdExact} mono />
                <DetailRow
                  label="Last used"
                  value={selected.lastUsedExact}
                  mono
                />
              </div>
            </div>

            {selected.status !== "Revoked" ? (
              <div className="flex justify-end items-center gap-2 bg-surface-subtle/50 px-4 py-3 border-border border-t rounded-b-xl">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!canRevoke(selected).ok}
                  onClick={() => requestRevoke(selected)}
                >
                  <Trash2 />
                  Revoke Key
                </Button>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      {/* One-Time Secret Reveal Dialog */}
      <Dialog
        open={revealOpen}
        onOpenChange={(open) => {
          setRevealOpen(open);
          if (!open) setGeneratedSecret(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your New API Key</DialogTitle>
            <DialogDescription>
              Copy and store this key somewhere safe. You will not be able to
              view it again after closing this window.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-3">
            <CopyBar
              value={generatedSecret ?? "—"}
              onCopied={() =>
                toast.success("API key copied", {
                  description: "Store it in your application environment.",
                })
              }
            />
            <div className="flex items-start gap-2 bg-signal-warning/8 px-3 py-2 border border-signal-warning/20 rounded-lg text-[11px] text-signal-warning">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                For security, we only store an Argon2id hash and cannot recover
                this secret later.
              </span>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button size="sm" onClick={() => setRevealOpen(false)}>
              I&apos;ve stored it safely
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Confirmation AlertDialog */}
      <AlertDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isRevoking) setRevokeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>
              Any service sending telemetry with{" "}
              <code className="font-mono text-foreground">
                {revokeTarget?.prefix}
              </code>{" "}
              will immediately be rejected with{" "}
              <code className="font-mono">401 Unauthorized</code>. This cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRevoking}
              onClick={(e) => {
                e.preventDefault();
                void confirmRevoke();
              }}
            >
              {isRevoking ? (
                <>
                  <Loader2 className="animate-spin" />
                  Revoking…
                </>
              ) : (
                "Revoke key"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
    <div className="flex justify-between items-center gap-4 px-3 py-2.5">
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
