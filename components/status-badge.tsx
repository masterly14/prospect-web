import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<string, string> = {
  queued: "bg-muted text-muted-foreground",
  scraping: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  qualifying: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  awaiting_review: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  enriching: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  ready: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-destructive/15 text-destructive",
  failed: "bg-destructive/15 text-destructive",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "rounded-full border-0 font-medium",
        STATUS_STYLES[status] ?? "bg-muted text-muted-foreground"
      )}
    >
      {status}
    </Badge>
  )
}
