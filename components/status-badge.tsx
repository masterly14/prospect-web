import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<string, string> = {
  queued: "bg-muted/50 text-muted-foreground border-border/50",
  scraping: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  qualifying: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  awaiting_review: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  enriching: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  ready: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
  failed: "bg-destructive/10 text-destructive border-destructive/20",
}

const STATUS_LABELS: Record<string, string> = {
  queued: "En cola",
  scraping: "Scrapeando",
  qualifying: "Calificando",
  awaiting_review: "Revisión",
  enriching: "Enriqueciendo",
  ready: "Listo",
  rejected: "Descartado",
  failed: "Falló",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md px-1.5 py-0 font-medium text-[10px] uppercase tracking-wider",
        STATUS_STYLES[status] ?? "bg-muted/50 text-muted-foreground border-border/50"
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </Badge>
  )
}
