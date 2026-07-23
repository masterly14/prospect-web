import Link from "next/link"
import type { Lead, Qualification } from "@prisma/client"
import { ExternalLink } from "lucide-react"

import { PipelineActions } from "@/components/pipeline-actions"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type LeadRow = Lead & {
  qualifications: Qualification[]
}

function siteHref(seedUrl: string) {
  try {
    return new URL(seedUrl).toString()
  } catch {
    return seedUrl.startsWith("http") ? seedUrl : `https://${seedUrl}`
  }
}

export function LeadsTable({ leads }: { leads: LeadRow[] }) {
  if (leads.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
        No hay leads con estos filtros. Añade uno o ejecuta{" "}
        <code className="text-xs">npm run db:seed</code>.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead>Empresa</TableHead>
            <TableHead>Sitio</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>ICP</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Confianza</TableHead>
            <TableHead>Ciudades</TableHead>
            <TableHead>Contacto</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => {
            const q = lead.qualifications[0]
            const score = lead.latestScore ?? q?.score
            const confidence = lead.latestConfidence ?? q?.nivelConfianza
            const esIcp = lead.latestEsIcp ?? q?.esIcp
            const cities = lead.ciudades.length
              ? lead.ciudades
              : (q?.ciudades ?? [])
            const site = siteHref(lead.seedUrl)

            return (
              <TableRow key={lead.id}>
                <TableCell>
                  <Link
                    href={`/leads/${lead.id}`}
                    className="font-medium hover:underline"
                  >
                    {lead.companyName ?? lead.domain}
                  </Link>
                  {lead.lastError ? (
                    <p className="mt-1 max-w-xs truncate text-xs text-destructive">
                      {lead.lastError}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <a
                    href={site}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-[14rem] items-center gap-1 truncate text-sm text-foreground underline-offset-2 hover:underline"
                    title={site}
                  >
                    {lead.domain}
                    <ExternalLink className="size-3.5 shrink-0 opacity-70" />
                  </a>
                </TableCell>
                <TableCell>
                  <StatusBadge status={lead.status} />
                </TableCell>
                <TableCell>
                  {esIcp == null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : esIcp ? (
                    <Badge variant="secondary">Sí</Badge>
                  ) : (
                    <Badge variant="outline">No</Badge>
                  )}
                </TableCell>
                <TableCell className="tabular-nums">{score ?? "—"}</TableCell>
                <TableCell>{confidence ?? "—"}</TableCell>
                <TableCell className="max-w-[10rem] truncate text-muted-foreground">
                  {cities.length ? cities.join(", ") : "—"}
                </TableCell>
                <TableCell className="max-w-[12rem] truncate text-xs text-muted-foreground">
                  {lead.email ?? lead.phone ?? lead.whatsapp ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end">
                    <PipelineActions leadId={lead.id} status={lead.status} />
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
