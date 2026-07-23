"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import type { CallAttempt, Lead, Qualification } from "@prisma/client"
import { Phone } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const OUTCOMES = [
  { id: "no_answer", label: "No contesta" },
  { id: "wrong_number", label: "Número malo" },
  { id: "gatekeeper", label: "Gatekeeper" },
  { id: "pitched", label: "Pitch hecho" },
  { id: "interested", label: "Interesado" },
  { id: "meeting_set", label: "Reunión" },
  { id: "not_icp", label: "No ICP" },
  { id: "competitor", label: "Competidor" },
  { id: "not_interested", label: "No interesado" },
  { id: "callback", label: "Callback" },
  { id: "do_not_call", label: "No llamar" },
] as const

type CallLead = Lead & {
  callAttempts: CallAttempt[]
  qualifications: Qualification[]
}

export function CallQueue({ leads }: { leads: CallLead[] }) {
  if (leads.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No hay leads listos para llamar. Corre discovery o espera a que haya ICP con
          teléfono.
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

  async function logOutcome(outcome: (typeof OUTCOMES)[number]["id"]) {
    setError(null)
    const res = await fetch(`/api/leads/${lead.id}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcome }),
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
          <p className="mt-1 text-sm text-muted-foreground">{lead.domain}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">score {score ?? "—"}</Badge>
            <Badge variant="outline">{lead.outreachStatus}</Badge>
            {lead.ciudades.slice(0, 3).map((city) => (
              <Badge key={city} variant="outline">
                {city}
              </Badge>
            ))}
          </div>
        </div>
        <div className="text-right">
          <a
            href={phone ? `tel:${phone.replace(/\s+/g, "")}` : undefined}
            className="inline-flex items-center gap-2 text-lg font-semibold tabular-nums"
          >
            <Phone className="size-4" />
            {phone ?? "Sin teléfono"}
          </a>
          {lead.whatsapp && lead.phone !== lead.whatsapp ? (
            <p className="mt-1 text-xs text-muted-foreground">WA {lead.whatsapp}</p>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {OUTCOMES.map((outcome) => (
            <Button
              key={outcome.id}
              size="sm"
              variant={
                outcome.id === "meeting_set"
                  ? "default"
                  : outcome.id === "do_not_call" || outcome.id === "not_icp"
                    ? "destructive"
                    : "outline"
              }
              disabled={pending}
              onClick={() => void logOutcome(outcome.id)}
            >
              {outcome.label}
            </Button>
          ))}
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {lead.callAttempts[0] ? (
          <p className="text-xs text-muted-foreground">
            Último: {lead.callAttempts[0].outcome} ·{" "}
            {lead.callAttempts[0].calledAt.toISOString()}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
