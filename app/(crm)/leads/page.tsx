import { Suspense } from "react"
import type { LeadSource, LeadStatus } from "@prisma/client"

import { LeadFilters } from "@/components/crm/lead-filters"
import { LeadsTable } from "@/components/crm/leads-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listLeads } from "@/lib/leads/queries"

export const dynamic = "force-dynamic"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const status = (typeof params.status === "string" ? params.status : "all") as
    | LeadStatus
    | "all"
  const source = (typeof params.source === "string" ? params.source : "all") as
    | LeadSource
    | "all"
  const icp = (typeof params.icp === "string" ? params.icp : "all") as
    | "all"
    | "yes"
    | "no"
    | "unknown"
  const q = typeof params.q === "string" ? params.q : undefined

  let leads: Awaited<ReturnType<typeof listLeads>> = []
  let dbError: string | null = null

  try {
    leads = await listLeads({ status, source, icp, q })
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Database unavailable"
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
        <p className="text-sm text-muted-foreground">
          Inventario de operadores. Filtra por estado, ICP y fuente.
        </p>
      </header>

      <Suspense fallback={null}>
        <LeadFilters />
      </Suspense>

      {dbError ? (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Error de base de datos</CardTitle>
            <CardDescription>{dbError}</CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
      ) : (
        <LeadsTable leads={leads} />
      )}
    </div>
  )
}
