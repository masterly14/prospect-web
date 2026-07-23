"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const STATUSES = [
  "all",
  "queued",
  "scraping",
  "qualifying",
  "awaiting_review",
  "enriching",
  "ready",
  "rejected",
  "failed",
] as const

export function LeadFilters() {
  const router = useRouter()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startTransition(() => {
      router.push(`/leads?${next.toString()}`)
    })
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex min-w-[14rem] flex-1 flex-col gap-1.5">
        <Label htmlFor="q">Buscar</Label>
        <Input
          id="q"
          placeholder="Dominio, empresa, email…"
          defaultValue={params.get("q") ?? ""}
          disabled={pending}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              update("q", (event.target as HTMLInputElement).value)
            }
          }}
        />
      </div>
      <FilterSelect
        label="Estado"
        value={params.get("status") ?? "all"}
        disabled={pending}
        onChange={(value) => update("status", value)}
        options={STATUSES.map((status) => ({
          value: status,
          label: status === "all" ? "Todos" : status,
        }))}
      />
      <FilterSelect
        label="ICP"
        value={params.get("icp") ?? "all"}
        disabled={pending}
        onChange={(value) => update("icp", value)}
        options={[
          { value: "all", label: "Todos" },
          { value: "yes", label: "Sí" },
          { value: "no", label: "No" },
          { value: "unknown", label: "Sin calificar" },
        ]}
      />
      <FilterSelect
        label="Fuente"
        value={params.get("source") ?? "all"}
        disabled={pending}
        onChange={(value) => update("source", value)}
        options={[
          { value: "all", label: "Todas" },
          { value: "seed", label: "seed" },
          { value: "manual", label: "manual" },
          { value: "discovery", label: "discovery" },
        ]}
      />
    </div>
  )
}

function FilterSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <div className="flex w-full flex-col gap-1.5 sm:w-40">
      <Label>{label}</Label>
      <select
        className="h-9 w-full appearance-none rounded-md border border-border/50 bg-card px-3 text-sm text-foreground shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
