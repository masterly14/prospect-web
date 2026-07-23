import Link from "next/link"
import { notFound } from "next/navigation"
import { ExternalLink } from "lucide-react"

import { LeadNotesForm } from "@/components/crm/lead-notes-form"
import { PipelineActions } from "@/components/pipeline-actions"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { EvidenceItem } from "@/lib/agents/contracts"
import { getLeadDetail } from "@/lib/leads/queries"

export const dynamic = "force-dynamic"

type Params = { params: Promise<{ id: string }> }

export default async function LeadDetailPage({ params }: Params) {
  const { id } = await params
  const lead = await getLeadDetail(id).catch(() => null)
  if (!lead) notFound()

  const qualification = lead.qualifications[0]
  const enrichment = lead.enrichments[0]
  const evidence = (qualification?.evidencia ?? []) as EvidenceItem[]
  const score = lead.latestScore ?? qualification?.score
  const confidence = lead.latestConfidence ?? qualification?.nivelConfianza
  const esIcp = lead.latestEsIcp ?? qualification?.esIcp
  const cities = lead.ciudades.length ? lead.ciudades : (qualification?.ciudades ?? [])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link href="/leads" className="text-xs text-muted-foreground hover:underline">
          ← Volver a leads
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {lead.companyName ?? lead.domain}
              </h1>
              <StatusBadge status={lead.status} />
              <Badge variant="outline">{lead.source}</Badge>
              <Badge variant="secondary">{lead.outreachStatus}</Badge>
            </div>
            <a
              href={lead.seedUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
            >
              {lead.seedUrl}
              <ExternalLink className="size-3.5" />
            </a>
          </div>
          <PipelineActions leadId={lead.id} status={lead.status} />
        </div>
        {lead.lastError ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {lead.lastError}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetaCard label="Score" value={score != null ? String(score) : "—"} />
        <MetaCard label="ICP" value={esIcp == null ? "—" : esIcp ? "Sí" : "No"} />
        <MetaCard label="Confianza" value={confidence ?? "—"} />
        <MetaCard
          label="Unidades est."
          value={
            lead.unidadesEstimadas != null
              ? String(lead.unidadesEstimadas)
              : qualification?.unidadesEstimadas != null
                ? String(qualification.unidadesEstimadas)
                : "—"
          }
        />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="evidence">Evidencia</TabsTrigger>
          <TabsTrigger value="calls">Llamadas</TabsTrigger>
          <TabsTrigger value="scrape">Scrape</TabsTrigger>
          <TabsTrigger value="activity">Actividad</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Contacto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Row label="Fundador" value={lead.founderName ?? enrichment?.founderName} />
                <Row label="Email" value={lead.email ?? enrichment?.email ?? qualification?.contactoEmail} />
                <Row label="Teléfono" value={lead.phone ?? enrichment?.phone ?? qualification?.contactoTelefono} />
                <Row label="WhatsApp" value={lead.whatsapp ?? enrichment?.whatsapp ?? qualification?.contactoWhatsapp} />
                <Row label="Ciudades" value={cities.length ? cities.join(", ") : null} />
                <Row
                  label="CTA propietarios"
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

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Calificación</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {qualification ? (
                  <>
                    <Row label="Modelo" value={qualification.modelId} />
                    <Row label="Prompt" value={qualification.promptVersion} />
                    <Row
                      label="Tokens"
                      value={`in ${qualification.inputTokens ?? "—"} / out ${qualification.outputTokens ?? "—"}`}
                    />
                    <Row
                      label="Evidencia validada"
                      value={qualification.evidenceValidated ? "Sí" : "Parcial / no"}
                    />
                    {qualification.razonDescarte ? (
                      <p className="rounded-lg bg-muted/40 p-3 text-muted-foreground">
                        {qualification.razonDescarte}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-muted-foreground">Sin calificación todavía.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Notas</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {lead.notes ? (
                <p className="rounded-lg bg-muted/40 p-3 text-sm">{lead.notes}</p>
              ) : null}
              <LeadNotesForm leadId={lead.id} />
              {lead.leadNotes.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {lead.leadNotes.map((note) => (
                    <li key={note.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                      <p>{note.body}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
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
                <li key={`${item.quote}-${index}`} className="rounded-xl border border-border p-4">
                  <p className="text-xs font-medium text-muted-foreground">{item.signal}</p>
                  <blockquote className="mt-2 border-l-2 border-border pl-3 text-sm italic">
                    “{item.quote}”
                  </blockquote>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs text-muted-foreground hover:underline"
                    >
                      {item.url}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="calls" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Outreach</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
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
            <p className="text-sm text-muted-foreground">
              Sin intentos aún. Usa la cola en{" "}
              <Link href="/calls" className="underline">
                /calls
              </Link>
              .
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {lead.callAttempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="rounded-xl border border-border px-3 py-2 text-sm"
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
            <p className="text-sm text-muted-foreground">Sin snapshots todavía.</p>
          ) : null}
          {lead.scrapeSnapshots.map((snap) => (
            <details key={snap.id} className="rounded-xl border border-border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                {snap.url}
                {snap.error ? (
                  <span className="ml-2 text-xs text-destructive">({snap.error})</span>
                ) : null}
              </summary>
              <p className="mt-2 text-xs text-muted-foreground">
                {snap.title ?? "Sin título"} · {snap.scrapedAt.toISOString()}
              </p>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-xs leading-relaxed">
                {snap.textContent.slice(0, 5000)}
                {snap.textContent.length > 5000 ? "…" : ""}
              </pre>
            </details>
          ))}
        </TabsContent>

        <TabsContent value="activity" className="mt-4 flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">Revisiones</h2>
            {lead.reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin revisiones humanas aún.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {lead.reviews.map((review) => (
                  <li key={review.id} className="rounded-xl border border-border px-3 py-2 text-sm">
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

          <Separator />

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">Workflow</h2>
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="grid grid-cols-[1fr_1fr_0.5fr_1.2fr] gap-2 border-b border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <span>Etapa</span>
                <span>Run</span>
                <span>ms</span>
                <span>Error</span>
              </div>
              {lead.workflowRuns.map((run) => (
                <div
                  key={run.id}
                  className="grid grid-cols-[1fr_1fr_0.5fr_1.2fr] gap-2 border-b border-border px-3 py-2 text-xs last:border-b-0"
                >
                  <span>{run.stage}</span>
                  <span className="truncate font-mono">{run.runId}</span>
                  <span>{run.latencyMs ?? "—"}</span>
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
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  )
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium break-all">{value ?? "—"}</span>
    </div>
  )
}
