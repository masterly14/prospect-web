"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function RunDiscoveryCard() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  async function run() {
    setError(null)
    setResult(null)
    const res = await fetch("/api/discovery/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        maxQueries: 16,
        count: 10,
        maxPromote: 10,
        startPipeline: true,
        requirePhone: false,
        promote: true,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "Discovery falló")
      return
    }
    setResult(
      `Batch ${data.batchKey}: ${data.summary?.uniqueCandidateDomains ?? 0} dominios · promovidos ${data.promotion?.promoted ?? 0} · sin contacto ${data.promotion?.skippedNoContact ?? 0}`
    )
    startTransition(() => router.refresh())
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Discovery diario</CardTitle>
        <CardDescription>
          Brave → DB → probe de contacto → solo promueve a pipeline si hay teléfono o es
          enriquecible (email/página contacto).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button disabled={pending} onClick={() => void run()}>
          {pending ? "Corriendo…" : "Correr discovery ahora"}
        </Button>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {result ? <p className="text-sm text-muted-foreground">{result}</p> : null}
      </CardContent>
    </Card>
  )
}
