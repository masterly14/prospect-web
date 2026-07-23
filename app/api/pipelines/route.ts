import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { normalizeDomain, normalizeUrl } from "@/lib/scraping/utils"
import { runLeadPipelineDirect } from "@/lib/workflows/run-pipeline-direct"

const startSchema = z.object({
  leadId: z.string().min(1).optional(),
  seedUrl: z.string().url().optional(),
})

export async function GET() {
  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      qualifications: { orderBy: { createdAt: "desc" }, take: 1 },
      workflowRuns: { orderBy: { startedAt: "desc" }, take: 1 },
    },
  })

  return NextResponse.json({ leads })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const parsed = startSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  let leadId = parsed.data.leadId

  if (!leadId && parsed.data.seedUrl) {
    const seedUrl = normalizeUrl(parsed.data.seedUrl)
    const domain = normalizeDomain(seedUrl)
    const lead = await prisma.lead.upsert({
      where: { domain },
      create: { domain, seedUrl, status: "queued", source: "manual" },
      update: { seedUrl, status: "queued", lastError: null },
    })
    leadId = lead.id
  }

  if (!leadId) {
    return NextResponse.json({ error: "leadId or seedUrl is required" }, { status: 400 })
  }

  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 })
  }

  if (["scraping", "qualifying", "enriching"].includes(lead.status)) {
    return NextResponse.json(
      { error: "Lead pipeline already running", lead },
      { status: 409 }
    )
  }

  await prisma.lead.update({
    where: { id: leadId },
    data: { status: "queued", lastError: null },
  })

  // Prefer durable Workflow when available; fall back to direct local pipeline.
  try {
    const { start } = await import("workflow/api")
    const { leadPipelineWorkflow } = await import("@/lib/workflows/lead-pipeline")
    const run = await start(leadPipelineWorkflow, [leadId])
    return NextResponse.json({
      message: "Pipeline started (workflow)",
      mode: "workflow",
      leadId,
      runId: run.runId,
    })
  } catch {
    const result = await runLeadPipelineDirect(leadId)
    return NextResponse.json({
      message: "Pipeline completed to awaiting_review (direct)",
      mode: "direct",
      leadId,
      status: result.status,
      score: result.qualification.score,
      esIcp: result.qualification.esIcp,
      runId: result.runId,
    })
  }
}
