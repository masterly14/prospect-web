"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import type { CallAttempt, Lead, Qualification } from "@prisma/client"
import { ExternalLink, Phone, RotateCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const RECALL_ACTIONS = [
  {
    id: "no_answer" as const,
    label: "No contestó · ya",
    hours: 0,
    variant: "default" as const,
  },
  {
    id: "no_answer" as const,
    label: "No contestó · 2h",
    hours: 2,
    variant: "outline" as const,
  },
  {
    id: "no_answer" as const,
    label: "No contestó · mañana",
    hours: 24,
    variant: "outline" as const,
  },
  {
    id: "callback" as const,
    label: "Callback · mañana",
    hours: 24,
    variant: "outline" as const,
  },
]

const OTHER_OUTCOMES = [
  { id: "meeting_set", label: "Reunión", variant: "default" as const },
  { id: "interested", label: "Interesado", variant: "outline" as const },
  { id: "pitched", label: "Pitch hecho", variant: "outline" as const },
  { id: "gatekeeper", label: "Gatekeeper", variant: "outline" as const },
  { id: "wrong_number", label: "Número malo", variant: "outline" as const },
  { id: "not_interested", label: "No interesado", variant: "outline" as const },
  { id: "not_icp", label: "No ICP", variant: "destructive" as const },
  { id: "competitor", label: "Competidor", variant: "destructive" as const },
  { id: "do_not_call", label: "No llamar", variant: "destructive" as const },
] as const

type CallLead = Lead & {
  callAttempts: CallAttempt[]
  qualifications: Qualification[]
}

function siteHref(seedUrl: string) {
  try {
    const url = new URL(seedUrl)
    return url.toString()
  } catch {
    return seedUrl.startsWith("http") ? seedUrl : `https://${seedUrl}`
  }
}

export function CallQueue({ leads }: { leads: CallLead[] }) {
  if (leads.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No hay leads listos para llamar. Corre discovery o espera a que haya ICP con
          teléfono. Los “no contestó” vuelven solos cuando toca rellamar.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {leads.map((lead) => (
        <CallCard key={lead.id} lead={lead} />
      ))}
    </div>
  )
}

function CallCard({ lead }: { lead: CallLead }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const phone = lead.phone ?? lead.whatsapp
  const score = lead.latestScore ?? lead.qualifications[0]?.score
  const isRecall =
    lead.callAttemptCount > 0 ||
    lead.outreachStatus === "no_answer" ||
    lead.outreachStatus === "callback"
  const site = siteHref(lead.seedUrl)

  async function logOutcome(
    outcome: string,
    opts?: { hours?: number; notes?: string }
  ) {
    setError(null)
    const nextActionAt =
      opts?.hours == null
        ? undefined
        : new Date(Date.now() + opts.hours * 60 * 60 * 1000).toISOString()

    const res = await fetch(`/api/leads/${lead.id}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        outcome,
        notes: opts?.notes,
        nextActionAt,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "No se pudo guardar")
      return
    }
    startTransition(() => router.refresh())
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0">
          <CardTitle className="text-base">
            <Link href={`/leads/${lead.id}`} className="hover:underline">
              {lead.companyName ?? lead.domain}
            </Link>
          </CardTitle>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <a
              href={site}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              <ExternalLink className="size-3.5 shrink-0" />
              {lead.domain}
            </a>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary" className="bg-secondary/50 font-normal">score {score ?? "—"}</Badge>
            {isRecall ? (
              <Badge variant="default" className="gap-1 font-normal">
                <RotateCcw className="size-3" />
                Rellamar · intento {Math.max(lead.callAttemptCount, 1)}
              </Badge>
            ) : (
              <Badge variant="outline" className="font-normal border-border/50">1ª llamada</Badge>
            )}
            <Badge variant="outline" className="font-normal border-border/50">{lead.outreachStatus}</Badge>
            {lead.ciudades.slice(0, 3).map((city) => (
              <Badge key={city} variant="outline" className="font-normal border-border/50">
                {city}
              </Badge>
            ))}
          </div>
        </div>
        <div className="text-right shrink-0">
          <a
            href={phone ? `tel:${phone.replace(/\s+/g, "")}` : undefined}
            className="inline-flex items-center gap-2 rounded-md bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            <Phone className="size-3.5" />
            {phone ?? "Sin teléfono"}
          </a>
          {lead.whatsapp && lead.phone !== lead.whatsapp ? (
            <p className="mt-2 text-xs text-muted-foreground">WA {lead.whatsapp}</p>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-4 border-t border-border/30">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="mb-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              No contestó / Volver a llamar
            </p>
            <div className="flex flex-wrap gap-2">
              {RECALL_ACTIONS.map((action) => (
                <Button
                  key={`${action.id}-${action.hours}`}
                  size="sm"
                  variant={action.variant === "default" ? "secondary" : "outline"}
                  className="h-7 text-xs"
                  disabled={pending}
                  onClick={() =>
                    void logOutcome(action.id, {
                      hours: action.hours,
                      notes:
                        action.hours === 0
                          ? "No contestó; rellamar de inmediato"
                          : `No contestó; rellamar en ${action.hours}h`,
                    })
                  }
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Resultado de la llamada
            </p>
            <div className="flex flex-wrap gap-2">
              {OTHER_OUTCOMES.map((outcome) => (
                <Button
                  key={outcome.id}
                  size="sm"
                  variant={outcome.variant === "default" ? "default" : outcome.variant === "destructive" ? "destructive" : "outline"}
                  className="h-7 text-xs"
                  disabled={pending}
                  onClick={() => void logOutcome(outcome.id)}
                >
                  {outcome.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {lead.callAttempts[0] ? (
          <p className="text-xs text-muted-foreground">
            Último: {lead.callAttempts[0].outcome} · intento #{lead.callAttemptCount} ·{" "}
            {new Date(lead.callAttempts[0].calledAt).toLocaleString("es-CO")}
            {lead.nextCallAt
              ? ` · próximo ${new Date(lead.nextCallAt).toLocaleString("es-CO")}`
              : null}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
