import { AppShell } from "@/components/crm/app-shell"
import { TooltipProvider } from "@/components/ui/tooltip"

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <AppShell>{children}</AppShell>
    </TooltipProvider>
  )
}
