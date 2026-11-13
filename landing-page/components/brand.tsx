import Image from "next/image"
import Link from "next/link"

export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none"
      aria-label="LogHarbor home"
    >
      <Image src="/logo.svg" alt="" width={40} height={48} className="h-7 w-auto" priority />
      <span className="text-sm font-semibold tracking-[-0.02em] text-white">LogHarbor</span>
    </Link>
  )
}
