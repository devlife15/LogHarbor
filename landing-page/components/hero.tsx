import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { Button } from "@/components/ui/button"

export function Hero() {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        aria-hidden="true"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent 0, transparent calc(8.333% - 1px), rgba(255,255,255,0.055) calc(8.333% - 1px), rgba(255,255,255,0.055) 8.333%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 65% 78% at 50% 100%, rgba(182,242,46,0.16) 0%, rgba(92,118,37,0.08) 30%, rgba(7,8,9,0) 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-white/18 via-white/5 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 pt-[clamp(2.5rem,8vh,7.5rem)] sm:px-8 lg:px-10">
        <div className="max-w-[760px]">
          <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.045] p-1 pr-3 font-mono text-[9px] text-white/55 sm:text-[10px]">
            <span className="rounded-full border border-[#B6F22E]/20 bg-[#B6F22E]/10 px-2 py-1 font-sans font-medium text-[#B6F22E]">
              In development
            </span>
            <span className="truncate">A focused path from event to answer</span>
            <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
          </div>

          <h1 className="text-balance text-[clamp(2.25rem,5.1vw,4.65rem)] font-medium leading-[0.98] tracking-[-0.06em]">
            Every application event.
            <br />
            One focused console.
          </h1>

          <p className="text-pretty mt-5 max-w-[620px] text-[clamp(0.78rem,1.2vw,0.98rem)] leading-6 text-white/52 sm:leading-7">
            Collect, process, and explore project-scoped logs and errors through
            a durable observability pipeline built for clarity.
          </p>

          <div className="mt-7 flex items-center gap-5 sm:mt-8">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-white px-6 text-black shadow-none hover:bg-white/85"
            >
              <Link href="#overview">Explore the platform</Link>
            </Button>
            <Link
              href="#overview"
              className="group inline-flex items-center gap-2 text-xs font-medium text-white/72 transition-colors hover:text-white"
            >
              View architecture
              <ArrowUpRight
                className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
