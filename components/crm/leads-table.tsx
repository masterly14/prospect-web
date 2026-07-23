"use client"

import { useState } from "react"
import type { Lead, Qualification } from "@prisma/client"
import { ExternalLink, MoreHorizontal, Phone, Mail } from "lucide-react"

import { PipelineActions } from "@/components/pipeline-actions"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LeadDetailSheet } from "@/components/crm/lead-detail-sheet"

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
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)

  if (leads.length === 0) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-border/50 bg-muted/10 px-6 py-12 text-center">
        <p className="text-sm text-muted-foreground">No hay leads en esta vista.</p>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {leads.map((lead) => {
          const q = lead.qualifications[0]
          const score = lead.latestScore ?? q?.score
          const esIcp = lead.latestEsIcp ?? q?.esIcp
          const cities = lead.ciudades.length ? lead.ciudades : (q?.ciudades ?? [])
          const site = siteHref(lead.seedUrl)
          const hasPhone = Boolean(lead.phone || lead.whatsapp)
          const hasEmail = Boolean(lead.email)
          const isReview = lead.status === "awaiting_review"

          return (
            <div
              key={lead.id}
              className="group relative flex flex-col rounded-xl border border-border/50 bg-card p-4 text-card-foreground shadow-sm transition-all hover:border-border hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => setSelectedLeadId(lead.id)}
                    className="truncate text-sm font-semibold hover:underline text-left w-full"
                  >
                    {lead.companyName || lead.domain}
                  </button>
                  <a
                    href={site}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground"
                  >
                    <span className="truncate">{lead.domain}</span>
                    <ExternalLink className="size-3 opacity-50 shrink-0" />
                  </a>
                </div>
                {!isReview && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
                      <MoreHorizontal className="size-4 text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <div className="px-2 py-1.5">
                        <PipelineActions leadId={lead.id} status={lead.status} />
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <StatusBadge status={lead.status} />
                {esIcp != null && (
                  <Badge variant={esIcp ? "secondary" : "outline"} className="text-[10px]">
                    {esIcp ? "ICP" : "No ICP"} {score ? `· ${score}` : ""}
                  </Badge>
                )}
              </div>

              <div className="mt-auto pt-4 flex items-center justify-between text-xs text-muted-foreground">
                <div className="truncate pr-2">
                  {cities.length > 0 ? cities[0] : "Sin ciudad"}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {hasPhone && <Phone className="size-3.5" />}
                  {hasEmail && <Mail className="size-3.5" />}
                </div>
              </div>

              {isReview && (
                <div className="mt-4 pt-4 border-t border-border/50">
                  <PipelineActions leadId={lead.id} status={lead.status} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      <LeadDetailSheet
        leadId={selectedLeadId}
        open={!!selectedLeadId}
        onOpenChange={(open) => {
          if (!open) setSelectedLeadId(null)
        }}
      />
    </>
  )
}
