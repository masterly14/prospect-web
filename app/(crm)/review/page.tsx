import { LeadsTable } from "@/components/crm/leads-table"
import { listLeads } from "@/lib/leads/queries"

export const dynamic = "force-dynamic"

export default async function ReviewPage() {
  let leads: Awaited<ReturnType<typeof listLeads>> = []
  let dbError: string | null = null

  try {
    leads = await listLeads({ status: "awaiting_review" })
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Database unavailable"
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Revisión humana</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Calibración: el 100% de los leads calificados pasan por aquí antes de
          entrar a la cola de llamadas. Aprueba operadores tipo Cozy; descarta marketplaces/apps.
        </p>
      </header>

      {dbError ? (
        <p className="text-sm text-destructive">{dbError}</p>
      ) : (
        <LeadsTable leads={leads} />
      )}
    </div>
  )
}
