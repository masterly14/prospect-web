"use client"

import { useState, useEffect } from "react"
import { ExternalLink } from "lucide-react"

import { LeadNotesForm } from "@/components/crm/lead-notes-form"
import { PipelineActions } from "@/components/pipeline-actions"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { getLeadDetailAction } from "@/lib/leads/actions"
import type { EvidenceItem } from "@/lib/agents/contracts"

type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLeadDetailAction>>>

export function LeadDetailSheet({
  leadId,
  open,
  onOpenChange,
}: {
  leadId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [lead, setLead] = useState<LeadDetail | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && leadId) {
      setLoading(true)
      getLeadDetailAction(leadId).then((data) => {
        setLead(data)
        setLoading(false)
      })
    } else {
      setLead(null)
    }
  }, [open, leadId])

  if (!open) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl overflow-y-auto p-0">
        {loading || !lead ? (
          <div className="flex h-full items-center justify-center p-6">
            <p className="text-sm text-muted-foreground animate-pulse">Cargando detalles...</p>
          </div>
        ) : (
          <LeadDetailContent lead={lead} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function LeadDetailContent({ lead }: { lead: LeadDetail }) {
  const qualification = lead.qualifications[0]
  const enrichment = lead.enrichments[0]
  const evidence = (qualification?.evidencia ?? []) as EvidenceItem[]
  const score = lead.latestScore ?? qualification?.score
  const confidence = lead.latestConfidence ?? qualification?.nivelConfianza
  const esIcp = lead.latestEsIcp ?? qualification?.esIcp
  const cities = lead.ciudades.length ? lead.ciudades : (qualification?.ciudades ?? [])

  return (
    <div className="flex flex-col gap-6 p-6">
      <SheetHeader className="p-0 text-left">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-xl font-semibold tracking-tight truncate">
                  {lead.companyName ?? lead.domain}
                </SheetTitle>
                <StatusBadge status={lead.status} />
                <Badge variant="outline" className="text-[10px]">{lead.source}</Badge>
                <Badge variant="secondary" className="text-[10px]">{lead.outreachStatus}</Badge>
              </div>
              <a
                href={lead.seedUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline truncate max-w-full"
              >
                <ExternalLink className="size-3 shrink-0" />
                <span className="truncate">{lead.seedUrl}</span>
              </a>
            </div>
          </div>
          {lead.lastError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {lead.lastError}
            </p>
          ) : null}
        </div>
      </SheetHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetaCard label="Score" value={score != null ? String(score) : "—"} />
        <MetaCard label="ICP" value={esIcp == null ? "—" : esIcp ? "Sí" : "No"} />
        <MetaCard label="Confianza" value={confidence ?? "—"} />
        <MetaCard
          label="Unidades"
          value={
            lead.unidadesEstimadas != null
              ? String(lead.unidadesEstimadas)
              : qualification?.unidadesEstimadas != null
                ? String(qualification.unidadesEstimadas)
                : "—"
          }
        />
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full justify-start h-auto p-0 bg-transparent border-b border-border/50 rounded-none">
          <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2">Resumen</TabsTrigger>
          <TabsTrigger value="evidence" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2">Evidencia</TabsTrigger>
          <TabsTrigger value="calls" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2">Llamadas</TabsTrigger>
          <TabsTrigger value="scrape" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2">Scrape</TabsTrigger>
          <TabsTrigger value="activity" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2">Actividad</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="shadow-none border-border/50">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-medium">Contacto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs p-4 pt-0">
                <Row label="Fundador" value={lead.founderName ?? enrichment?.founderName} />
                <Row label="Email" value={lead.email ?? enrichment?.email ?? qualification?.contactoEmail} />
                <Row label="Teléfono" value={lead.phone ?? enrichment?.phone ?? qualification?.contactoTelefono} />
                <Row label="WhatsApp" value={lead.whatsapp ?? enrichment?.whatsapp ?? qualification?.contactoWhatsapp} />
                <Row label="Ciudades" value={cities.length ? cities.join(", ") : null} />
                <Row
                  label="Propietarios"
                  value={
                    lead.tieneCtaPropietarios == null && qualification == null
                      ? null
                      : (lead.tieneCtaPropietarios ?? qualification?.tieneCtaPropietarios)
                        ? "Sí"
                        : "No"
                  }
                />
              </CardContent>
            </Card>

            <Card className="shadow-none border-border/50">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-medium">Calificación</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs p-4 pt-0">
                {qualification ? (
                  <>
                    <Row label="Modelo" value={qualification.modelId} />
                    <Row label="Prompt" value={qualification.promptVersion} />
                    <Row
                      label="Tokens"
                      value={`in ${qualification.inputTokens ?? "—"} / out ${qualification.outputTokens ?? "—"}`}
                    />
                    <Row
                      label="Validada"
                      value={qualification.evidenceValidated ? "Sí" : "Parcial / no"}
                    />
                    {qualification.razonDescarte ? (
                      <div className="mt-2 rounded-md bg-muted/50 p-2.5 text-muted-foreground">
                        <span className="font-medium block mb-1">Razón descarte:</span>
                        {qualification.razonDescarte}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="text-muted-foreground">Sin calificación todavía.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-none border-border/50">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium">Notas</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 p-4 pt-0">
              {lead.notes ? (
                <p className="rounded-md bg-muted/50 p-3 text-xs">{lead.notes}</p>
              ) : null}
              <LeadNotesForm leadId={lead.id} />
              {lead.leadNotes.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {lead.leadNotes.map((note) => (
                    <li key={note.id} className="rounded-md border border-border/50 px-3 py-2 text-xs">
                      <p>{note.body}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {note.createdAt.toISOString()}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evidence" className="mt-4">
          {evidence.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin evidencia citada.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {evidence.map((item, index) => (
                <li key={`${item.quote}-${index}`} className="rounded-lg border border-border/50 p-4 bg-card">
                  <p className="text-xs font-medium text-foreground">{item.signal}</p>
                  <blockquote className="mt-2 border-l-2 border-primary/50 pl-3 text-xs italic text-muted-foreground">
                    “{item.quote}”
                  </blockquote>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground hover:underline truncate max-w-full"
                    >
                      <ExternalLink className="size-3 shrink-0" />
                      <span className="truncate">{item.url}</span>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="calls" className="mt-4 flex flex-col gap-4">
          <Card className="shadow-none border-border/50">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium">Outreach</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs p-4 pt-0">
              <Row label="Estado" value={lead.outreachStatus} />
              <Row label="Intentos" value={String(lead.callAttemptCount)} />
              <Row
                label="Última llamada"
                value={lead.lastCalledAt ? lead.lastCalledAt.toISOString() : null}
              />
              <Row
                label="Próxima acción"
                value={lead.nextCallAt ? lead.nextCallAt.toISOString() : null}
              />
            </CardContent>
          </Card>
          {lead.callAttempts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Sin intentos aún. Usa la cola en /calls.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {lead.callAttempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="rounded-md border border-border/50 px-3 py-2 text-xs bg-card"
                >
                  <span className="font-medium">{attempt.outcome}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {attempt.calledAt.toISOString()}
                    {attempt.objection ? ` · ${attempt.objection}` : ""}
                    {attempt.notes ? ` · ${attempt.notes}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="scrape" className="mt-4 flex flex-col gap-3">
          {lead.scrapeSnapshots.length === 0 ? (
            <p className="text-xs text-muted-foreground">Sin snapshots todavía.</p>
          ) : null}
          {lead.scrapeSnapshots.map((snap) => (
            <details key={snap.id} className="rounded-lg border border-border/50 p-3 bg-card">
              <summary className="cursor-pointer text-xs font-medium truncate">
                {snap.url}
                {snap.error ? (
                  <span className="ml-2 text-destructive">({snap.error})</span>
                ) : null}
              </summary>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {snap.title ?? "Sin título"} · {snap.scrapedAt.toISOString()}
              </p>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-md bg-muted/50 p-2 text-[10px] leading-relaxed font-mono">
                {snap.textContent.slice(0, 5000)}
                {snap.textContent.length > 5000 ? "…" : ""}
              </pre>
            </details>
          ))}
        </TabsContent>

        <TabsContent value="activity" className="mt-4 flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Revisiones</h2>
            {lead.reviews.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin revisiones humanas aún.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {lead.reviews.map((review) => (
                  <li key={review.id} className="rounded-md border border-border/50 px-3 py-2 text-xs bg-card">
                    <span className="font-medium">{review.decision}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {review.reviewedAt.toISOString()}
                      {review.reason ? ` · ${review.reason}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Separator className="bg-border/50" />

          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Workflow</h2>
            <div className="overflow-hidden rounded-md border border-border/50 bg-card">
              <div className="grid grid-cols-[1fr_1fr_0.5fr_1.2fr] gap-2 border-b border-border/50 bg-muted/30 px-3 py-2 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                <span>Etapa</span>
                <span>Run</span>
                <span>ms</span>
                <span>Error</span>
              </div>
              {lead.workflowRuns.map((run) => (
                <div
                  key={run.id}
                  className="grid grid-cols-[1fr_1fr_0.5fr_1.2fr] gap-2 border-b border-border/50 px-3 py-2 text-[10px] last:border-b-0"
                >
                  <span className="font-medium">{run.stage}</span>
                  <span className="truncate font-mono text-muted-foreground">{run.runId}</span>
                  <span className="text-muted-foreground">{run.latencyMs ?? "—"}</span>
                  <span className="truncate text-destructive">{run.error ?? "—"}</span>
                </div>
              ))}
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="shadow-none border-border/50 bg-muted/10">
      <CardHeader className="p-3 pb-1">
        <CardTitle className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-0">
        <p className="text-lg font-semibold tracking-tight truncate">{value}</p>
      </CardContent>
    </Card>
  )
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right font-medium truncate max-w-[60%]">{value ?? "—"}</span>
    </div>
  )
}