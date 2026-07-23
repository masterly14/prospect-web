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
          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <RunDiscoveryCard />
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Hoy</CardTitle>
                <CardDescription>
                  Prioriza{" "}
                  <Link href="/calls" className="underline">
                    /calls
                  </Link>{" "}
                  — solo ICP con teléfono.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Revisa grises en /review, llama en /calls, etiqueta outcomes. El discovery
                solo promueve candidatos con teléfono o email/página de contacto.
              </CardContent>
            </Card>
          </div>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Cola de revisión</h2>
              <Link href="/review" className="text-sm text-muted-foreground hover:underline">
                Ver todas
              </Link>
            </div>
            <LeadsTable leads={reviewQueue.slice(0, 8)} />
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Leads recientes</h2>
              <Link href="/leads" className="text-sm text-muted-foreground hover:underline">
                Ver listado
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
