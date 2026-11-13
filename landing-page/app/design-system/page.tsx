import { notFound } from "next/navigation"
import { Activity, Inbox, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const swatches = [
  ["Background", "bg-background"],
  ["Surface", "bg-surface"],
  ["Raised", "bg-surface-raised"],
  ["Brand", "bg-brand"],
  ["Success", "bg-success"],
  ["Warning", "bg-warning"],
  ["Info", "bg-info"],
  ["Error", "bg-destructive"],
]

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound()
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-16 sm:px-8">
      <header className="mb-16 border-b border-border pb-8">
        <Badge>Development only</Badge>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.05em] sm:text-6xl">
          Signal system
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
          The visual primitives for LogHarbor. Monochrome structure and semantic
          color reserved for monitoring data.
        </p>
      </header>

      <div className="space-y-16">
        <Showcase title="Color tokens">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {swatches.map(([name, color]) => (
              <div
                key={name}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                <div className={"h-20 " + color} />
                <p className="border-t border-border px-3 py-2 font-mono text-[10px] text-muted-foreground">
                  {name}
                </p>
              </div>
            ))}
          </div>
        </Showcase>

        <Showcase title="Typography">
          <div className="space-y-7 rounded-xl border border-border bg-surface p-6 sm:p-8">
            <p className="text-5xl font-semibold tracking-[-0.055em]">
              Display signal
            </p>
            <p className="text-3xl font-semibold tracking-[-0.04em]">
              Section heading
            </p>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Interface body copy uses a measured line height and lower contrast
              to preserve hierarchy on dark surfaces.
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              09:41:08.301 · evt_01J9K2M8Q4 · ap-south-1
            </p>
          </div>
        </Showcase>

        <Showcase title="Actions and status">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary action</Button>
            <Button variant="outline">Outline action</Button>
            <Button variant="ghost">Ghost action</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge>Selected</Badge>
            <Badge variant="success">Healthy</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="destructive">Error</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </div>
        </Showcase>

        <Showcase title="Monitoring surfaces">
          <div className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
            <article className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Events processed</p>
                  <p className="mt-3 text-3xl font-semibold tracking-[-0.04em]">
                    24,810
                  </p>
                </div>
                <Activity className="size-4 text-brand" />
              </div>
              <p className="mt-8 font-mono text-[10px] text-muted-foreground">
                Illustrative data · last 24 hours
              </p>
            </article>
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="flex h-11 items-center gap-2 border-b border-border px-4 text-xs">
                <Search className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Search events…</span>
              </div>
              <div className="divide-y divide-border font-mono text-[10px]">
                {[
                  ["09:41:08", "INFO", "request completed", "text-info"],
                  ["09:41:07", "WARN", "rate limit approaching", "text-warning"],
                  ["09:41:02", "ERROR", "upstream timeout", "text-destructive"],
                ].map(([time, level, message, tone]) => (
                  <div
                    key={time + level}
                    className="grid grid-cols-[70px_45px_1fr] gap-3 px-4 py-3"
                  >
                    <span className="text-muted-foreground">{time}</span>
                    <span className={tone}>{level}</span>
                    <span>{message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Showcase>

        <Showcase title="Empty and loading states">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid min-h-56 place-items-center rounded-xl border border-dashed border-border bg-surface/50 p-6 text-center">
              <div>
                <Inbox className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-4 text-sm font-medium">No events in this range</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Adjust the time window or send a test event.
                </p>
              </div>
            </div>
            <div
              className="space-y-3 rounded-xl border border-border bg-surface p-5"
              aria-label="Loading example"
            >
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-12 animate-pulse rounded-lg bg-muted/70" />
              <div className="h-12 animate-pulse rounded-lg bg-muted/70" />
              <div className="h-12 animate-pulse rounded-lg bg-muted/70" />
            </div>
          </div>
        </Showcase>
      </div>
    </main>
  )
}

function Showcase({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h2 className="mb-5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  )
}
