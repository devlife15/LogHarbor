import Link from "next/link"

import { Brand } from "@/components/brand"
import { ProfileMenu } from "@/components/profile-menu"

export function Header() {
  return (
    <header className="relative z-20 mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-20 sm:px-8 lg:px-10">
      <Brand />

      <nav
        aria-label="Primary navigation"
        className="hidden items-center gap-8 text-[13px] text-white/58 lg:flex"
      >
        <Link className="transition-colors hover:text-white" href="#overview">
          Product
        </Link>
        <Link className="transition-colors hover:text-white" href="#overview">
          Architecture
        </Link>
        <Link className="transition-colors hover:text-white" href="#overview">
          Features
        </Link>
        <Link className="transition-colors hover:text-white" href="#overview">
          Docs
        </Link>
      </nav>

      <div className="flex items-center gap-2 sm:gap-3">
        <ProfileMenu />
      </div>
    </header>
  )
}
