import {
  Check,
  CircleDot,
  Database,
  Radio,
  Server,
  Waypoints,
} from "lucide-react"

const pipeline = [
  { label: "Application", icon: Radio },
  { label: "Ingest API", icon: Server },
  { label: "JetStream", icon: Waypoints },
  { label: "ClickHouse", icon: Database },
]

const events = [
  {
    time: "09:41:08.214",
    level: "INFO",
    message: "checkout.session created",
    tone: "text-info",
  },
  {
    time: "09:41:08.267",
    level: "WARN",
    message: "retry budget at 72%",
    tone: "text-warning",
  },
  {
    time: "09:41:08.301",
    level: "ERROR",
    message: "payment.capture timed out",
    tone: "text-destructive",
  },
]

export function EventConsole() {
  return (
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-surface/95 shadow-[0_24px_100px_oklch(0_0_0/0.35)]">
      <div className="flex h-11 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2 text-xs font-medium">
          <CircleDot className="size-3.5 text-brand" aria-hidden="true" />
          Event journey
        </div>
        <div className="font-mono text-[10px] text-muted-foreground">
          evt_01J9K2M8Q4
        </div>
      </div>

      <div className="relative grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
        <span className="signal-line pointer-events-none absolute inset-y-0 left-0 z-10 w-full opacity-60" />
        {pipeline.map(({ label, icon: Icon }, index) => (
          <div key={label} className="relative bg-surface px-3 py-4 sm:px-4">
            <div className="mb-3 flex items-center justify-between">
              <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="font-mono text-[9px] text-muted-foreground">
                0{index + 1}
              </span>
            </div>
            <p className="text-xs font-medium">{label}</p>
            <div className="mt-1 flex items-center gap-1 font-mono text-[9px] text-success">
              <Check className="size-2.5" aria-hidden="true" />
              accepted
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Recent events
          </p>
          <span className="flex items-center gap-1.5 font-mono text-[9px] text-success">
            <span className="size-1.5 rounded-full bg-success shadow-[0_0_8px_var(--success)]" />
            stream connected
          </span>
        </div>

        <div className="divide-y divide-border/70 rounded-lg border border-border bg-background/45">
          {events.map((event) => (
            <div
              key={event.time + event.level}
              className="grid grid-cols-[82px_42px_1fr] items-center gap-2 px-3 py-2.5 font-mono text-[10px] sm:grid-cols-[94px_48px_1fr] sm:text-[11px]"
            >
              <span className="text-muted-foreground/70">{event.time}</span>
              <span className={event.tone}>{event.level}</span>
              <span className="truncate text-foreground/80">{event.message}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[9px] text-muted-foreground">
          <span>project / storefront-api</span>
          <span>env / production</span>
          <span>region / ap-south-1</span>
        </div>
      </div>
    </div>
  )
}
