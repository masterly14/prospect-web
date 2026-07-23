import Link from "next/link"
import type { Lead, Qualification } from "@prisma/client"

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

            return (
              <TableRow key={lead.id}>
                <TableCell>
                  <Link
                    href={`/leads/${lead.id}`}
                    className="font-medium hover:underline"
                  >
                    {lead.companyName ?? lead.domain}
                  </Link>
                  <p className="text-xs text-muted-foreground">{lead.domain}</p>
                  {lead.lastError ? (
                    <p className="mt-1 max-w-xs truncate text-xs text-destructive">
                      {lead.lastError}
                    </p>
                  ) : null}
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
