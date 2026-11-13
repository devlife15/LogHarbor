"use client"

import { useClerk, useUser } from "@clerk/nextjs"
import {
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Settings,
} from "lucide-react"
import Link from "next/link"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const menuItemClassName =
  "h-9 cursor-pointer gap-2.5 rounded-md px-2.5 text-[13px] text-white/60 focus:bg-white/[0.07] focus:text-white [&_svg]:text-white/35 focus:[&_svg]:text-white/70"

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export function ProfileMenu() {
  const { user, isLoaded, isSignedIn } = useUser()
  const { signOut } = useClerk()

  if (!isLoaded) {
    return (
      <div
        className="size-8 animate-pulse rounded-full border border-white/10 bg-white/[0.045]"
        aria-hidden="true"
      />
    )
  }

  if (!isSignedIn || !user) {
    return (
      <>
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="rounded-full px-3 text-white/65 hover:bg-white/5 hover:text-white"
        >
          <Link href="/sign-in">Login</Link>
        </Button>
        <Button
          asChild
          size="sm"
          className="rounded-full bg-[#B6F22E] px-4 text-black shadow-none hover:bg-[#C2F451]"
        >
          <Link href="/sign-up">Get started</Link>
        </Button>
      </>
    )
  }

  const displayName = user.fullName || user.username || "LogHarbor account"
  const email = user.primaryEmailAddress?.emailAddress
  const initials = getInitials(displayName)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full p-0 hover:bg-white/[0.06] focus-visible:border-transparent focus-visible:ring-0 data-[state=open]:bg-white/[0.08]"
          aria-label="Open account menu"
        >
          <Avatar className="size-8 ring-1 ring-white/15 transition-shadow hover:ring-white/30">
            <AvatarImage src={user.imageUrl} alt={displayName} />
            <AvatarFallback className="bg-[#B6F22E]/10 text-[11px] font-semibold tracking-wide text-[#B6F22E]">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-64 rounded-md border border-white/10 bg-[#0B0C0F]/95 p-1.5 text-white shadow-2xl shadow-black/50 backdrop-blur-xl"
      >
        <DropdownMenuLabel className="p-2.5 font-normal">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar size="lg" className="ring-1 ring-white/15">
              <AvatarImage src={user.imageUrl} alt="" />
              <AvatarFallback className="bg-[#B6F22E]/10 text-xs font-semibold tracking-wide text-[#B6F22E]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {displayName}
              </p>
              {email ? (
                <p className="mt-0.5 truncate text-xs text-white/40">{email}</p>
              ) : null}
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-white/10" />

        <DropdownMenuItem asChild className={menuItemClassName}>
          <Link href="http://localhost:3001" target="_blank" rel="noreferrer">
            <LayoutDashboard />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={menuItemClassName}>
          <Link
            href="http://localhost:3001/settings"
            target="_blank"
            rel="noreferrer"
          >
            <CreditCard />
            Billing
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={menuItemClassName}>
          <Link
            href="http://localhost:3001/settings"
            target="_blank"
            rel="noreferrer"
          >
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={menuItemClassName}>
          <a href="mailto:contact@oneminutelogs.com">
            <LifeBuoy />
            Support
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-white/10" />

        <DropdownMenuItem
          className="h-9 cursor-pointer gap-2.5 rounded-md px-2.5 text-[13px] text-white/50 focus:bg-white/[0.07] focus:text-white [&_svg]:text-white/30 focus:[&_svg]:text-white/70"
          onSelect={() => void signOut()}
        >
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
