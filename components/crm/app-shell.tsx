"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ClipboardCheck, LayoutDashboard, Phone, Users, Search } from "lucide-react"

import { AddLeadDialog } from "@/components/crm/add-lead-dialog"
import { cn } from "@/lib/utils"

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/review", label: "Revisión", icon: ClipboardCheck },
  { href: "/calls", label: "Llamadas", icon: Phone },
  { href: "/leads", label: "Directorio", icon: Users },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="flex min-h-svh w-full bg-background text-foreground selection:bg-primary/20">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border/50 bg-background/50 backdrop-blur-xl">
        <div className="flex h-14 items-center px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <div className="flex size-6 items-center justify-center rounded bg-primary text-primary-foreground">
              <span className="text-xs">RS</span>
            </div>
            Real State Pilot
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <div className="px-3 pb-2">
            <p className="px-2 text-xs font-medium text-muted-foreground/70 uppercase tracking-wider">
              Pipeline
            </p>
          </div>
          <nav className="flex flex-col gap-0.5 px-2">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 opacity-70" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="border-t border-border/50 p-4">
          <AddLeadDialog />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pl-64">
        <div className="mx-auto w-full max-w-6xl p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
