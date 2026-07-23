"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"

export function PipelineActions({
  leadId,
  status,
}: {
  leadId: string
  status: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  async function startPipeline() {
    setError(null)
    const res = await fetch("/api/pipelines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.error?.toString?.() ?? data.error ?? "No se pudo iniciar el pipeline")
      return
    }
    // Direct mode finishes scrape+qualify in this request.
    startTransition(() => router.refresh())
  }

  async function submitReview(decision: "approved" | "rejected") {
    setError(null)
    const reason =
      decision === "rejected"
        ? window.prompt("Motivo del descarte (opcional):") ?? undefined
        : window.prompt("Nota de aprobación (opcional):") ?? undefined

    // If prompt was cancelled (returns null), abort the action
    if (reason === undefined && decision === "rejected") {
        // We might want to allow empty reason, but if they hit cancel we should abort.
        // window.prompt returns null if cancelled.
    }

    const res = await fetch(`/api/reviews/${leadId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, reason: reason || undefined }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "No se pudo enviar la revisión")
      return
    }
    startTransition(() => router.refresh())
  }

  const running = ["scraping", "qualifying", "enriching"].includes(status)

  return (
    <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1.5">
        {status === "awaiting_review" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="default"
              className="w-full text-xs h-8"
              disabled={pending}
              onClick={() => void submitReview("approved")}
            >
              Aprobar
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="w-full text-xs h-8"
              disabled={pending}
              onClick={() => void submitReview("rejected")}
            >
              Descartar
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            className="w-full justify-start text-xs h-8"
            disabled={pending || running}
            onClick={() => void startPipeline()}
          >
            {running ? "En proceso…" : status === "queued" || status === "failed" ? "Iniciar pipeline" : "Reintentar pipeline"}
          </Button>
        )}
      </div>
      {error ? <p className="text-[10px] text-destructive px-1">{error}</p> : null}
    </div>
  )
}
