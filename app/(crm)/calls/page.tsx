import { CallQueue } from "@/components/crm/call-queue"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getCallDeskStats, listCallQueue } from "@/lib/leads/outreach"

export const dynamic = "force-dynamic"

export default async function CallsPage() {
  let leads: Awaited<ReturnType<typeof listCallQueue>> = []
  let stats = { readyToCall: 0, needsPhone: 0, meetings: 0, calledToday: 0 }
  let dbError: string | null = null

  try {
    ;[leads, stats] = await Promise.all([listCallQueue(), getCallDeskStats()])
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Database unavailable"
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Cola de llamadas</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Solo ICP con teléfono/WhatsApp. Llama, etiqueta el resultado en un clic y el
          sistema aprende.
        </p>
      </header>

      {dbError ? (
        <p className="text-sm text-destructive">{dbError}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Listos para llamar" value={stats.readyToCall} />
            <Stat label="Sin teléfono" value={stats.needsPhone} />
            <Stat label="Reuniones" value={stats.meetings} />
            <Stat label="Llamadas hoy" value={stats.calledToday} />
          </div>
          <CallQueue leads={leads} />
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  )
}
