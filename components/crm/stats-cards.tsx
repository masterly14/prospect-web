import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Stats = {
  total: number
  awaitingReview: number
  ready: number
  rejected: number
  icpYes: number
  readyToCall: number
  needsPhone: number
}

export function StatsCards({ stats }: { stats: Stats }) {
  const items = [
    { label: "Listos para llamar", value: stats.readyToCall, href: "/calls" },
    { label: "Sin teléfono", value: stats.needsPhone, href: "/leads" },
    {
      label: "En revisión",
      value: stats.awaitingReview,
      href: "/review",
    },
    { label: "ICP positivo", value: stats.icpYes, href: "/leads?icp=yes" },
    { label: "Total leads", value: stats.total, href: "/leads" },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((item) => (
        <Link key={item.label} href={item.href}>
          <Card className="transition-colors hover:bg-muted/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tabular-nums tracking-tight">
                {item.value}
              </p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}
