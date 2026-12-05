import Link from "next/link";
import { ArrowUpRight, KeyRound, Radio } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { Button } from "@/components/ui/button";
import { MetricStrip } from "@/components/ui/metric-strip";
import { StatusPill } from "@/components/ui/status-pill";
import { HairlineTableEmpty } from "@/components/ui/hairline-table";

export default function OverviewPage() {
  return (
    <AppShell
      section="Observe"
      title="Overview"
      headerActions={
        <Button asChild size="sm">
          <Link href="/api-keys">
            <KeyRound />
            Manage API Keys
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-[-0.025em] text-foreground">
              Overview
            </h1>
            <p className="text-xs text-muted-foreground">
              Pipeline health, ingestion throughput, and recent application
              events.
            </p>
          </div>
          <StatusPill tone="neutral">Awaiting first ingestion</StatusPill>
        </div>

        <MetricStrip
          items={[
            {
              label: "Events ingested (24h)",
              value: 0,
              sublabel: "No events received yet",
            },
            {
              label: "Error rate",
              value: "—",
              sublabel: "Requires ClickHouse pipeline",
            },
            {
              label: "Active issues",
              value: 0,
              sublabel: "Fingerprinting planned",
            },
            {
              label: "Queue backlog",
              value: 0,
              unit: "jobs",
              sublabel: "NATS JetStream pending",
            },
          ]}
        />

        <HairlineTableEmpty
          icon={<Radio className="size-4" />}
          title="No telemetry ingested yet"
          description="Create an API key first, then wire up the NestJS ingestion pipeline and SDK to see live logs and metrics here."
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/api-keys">
                Go to API Keys
                <ArrowUpRight />
              </Link>
            </Button>
          }
        />
      </div>
    </AppShell>
  );
}
