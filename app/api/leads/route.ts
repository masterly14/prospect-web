import { NextResponse } from "next/server"
import { z } from "zod"

import { prisma } from "@/lib/prisma"
import { listLeads } from "@/lib/leads/queries"
import { normalizeDomain, normalizeUrl } from "@/lib/scraping/utils"

const createLeadSchema = z.object({
  seedUrl: z.string().url(),
  companyName: z.string().min(1).max(200).optional(),
  notes: z.string().max(2000).optional(),
  startPipeline: z.boolean().optional(),
})

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const leads = await listLeads({
    status: (searchParams.get("status") as never) ?? "all",
    source: (searchParams.get("source") as never) ?? "all",
    icp: (searchParams.get("icp") as never) ?? "all",
    q: searchParams.get("q") ?? undefined,
  })
  return NextResponse.json({ leads })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const parsed = createLeadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const seedUrl = normalizeUrl(parsed.data.seedUrl)
  const domain = normalizeDomain(seedUrl)

  const lead = await prisma.lead.upsert({
    where: { domain },
    create: {
      domain,
      seedUrl,
      companyName: parsed.data.companyName,
      notes: parsed.data.notes,
      source: "manual",
      status: "queued",
    },
    update: {
      seedUrl,
      companyName: parsed.data.companyName ?? undefined,
      notes: parsed.data.notes ?? undefined,
      lastError: null,
    },
  })

  if (parsed.data.startPipeline) {
    const { start } = await import("workflow/api")
    const { leadPipelineWorkflow } = await import("@/lib/workflows/lead-pipeline")

    if (["scraping", "qualifying", "enriching"].includes(lead.status)) {
      return NextResponse.json(
        { error: "Lead pipeline already running", lead },
        { status: 409 }
      )
    }

    await prisma.lead.update({
      where: { id: lead.id },
      data: { status: "queued", lastError: null },
    })

    const run = await start(leadPipelineWorkflow, [lead.id])
    return NextResponse.json({ lead, runId: run.runId, message: "Lead created and pipeline started" })
  }

  return NextResponse.json({ lead, message: "Lead created" }, { status: 201 })
}
