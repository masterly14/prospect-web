import Link from "next/link"

import { LeadsTable } from "@/components/crm/leads-table"
import { RunDiscoveryCard } from "@/components/crm/run-discovery-card"
import { StatsCards } from "@/components/crm/stats-cards"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getCrmStats, listLeads } from "@/lib/leads/queries"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  let stats = null
  let reviewQueue: Awaited<ReturnType<typeof listLeads>> = []
  let recent: Awaited<ReturnType<typeof listLeads>> = []
  let dbError: string | null = null

  try {
    ;[stats, reviewQueue, recent] = await Promise.all([
      getCrmStats(),
      listLeads({ status: "awaiting_review" }),
      listLeads({}),
    ])
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Database unavailable"
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Fábrica de contactables: discovery → qualify → revisión → cola de cold call.
          Meta: 100 leads/semana listos para llamar.
        </p>
      </header>

      {dbError ? <DbError message={dbError} /> : null}

      {stats ? <StatsCards stats={stats} /> : null}

      {!dbError ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <RunDiscoveryCard />
            <Card className="bg-muted/10 border-border/50">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Prioridad de hoy</CardTitle>
                <CardDescription>
                  Revisa los leads en gris y llama a los aprobados.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground flex flex-col gap-2">
                <p>
                  1. Ve a <Link href="/review" className="text-foreground underline underline-offset-2 font-medium">Revisión</Link> para aprobar o descartar los leads calificados por la IA.
                </p>
                <p>
                  2. Ve a <Link href="/calls" className="text-foreground underline underline-offset-2 font-medium">Llamadas</Link> para contactar a los aprobados. El sistema prioriza los que tienen teléfono.
                </p>
              </CardContent>
            </Card>
          </div>

          <section className="flex flex-col gap-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Cola de revisión</h2>
              <Link href="/review" className="text-sm font-medium text-muted-foreground hover:text-foreground">
                Ver todas →
              </Link>
            </div>
            <LeadsTable leads={reviewQueue.slice(0, 8)} />
          </section>

          <section className="flex flex-col gap-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Leads recientes</h2>
              <Link href="/leads" className="text-sm font-medium text-muted-foreground hover:text-foreground">
                Ver directorio →
              </Link>
            </div>
            <LeadsTable leads={recent.slice(0, 12)} />
          </section>
        </>
      ) : null}
    </div>
  )
}

function DbError({ message }: { message: string }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardHeader>
        <CardTitle className="text-destructive">Base de datos no disponible</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Configura <code className="text-xs">DATABASE_URL</code> y{" "}
        <code className="text-xs">DIRECT_URL</code>, luego:
        <pre className="mt-2 overflow-auto rounded-lg bg-muted/50 p-3 text-xs">
          {`npx prisma migrate deploy\nnpm run db:seed`}
        </pre>
      </CardContent>
    </Card>
  )
}
