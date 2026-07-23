import { NextResponse } from "next/server"
import { reviewDecisionSchema } from "@/lib/agents/contracts"
import { prisma } from "@/lib/prisma"
import { continueAfterReviewDirect } from "@/lib/workflows/run-pipeline-direct"
import { reviewToken } from "@/lib/workflows/lead-pipeline"

type Params = { params: Promise<{ leadId: string }> }

export async function POST(request: Request, { params }: Params) {
  const { leadId } = await params
  const body = await request.json().catch(() => ({}))
  const parsed = reviewDecisionSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 })
  }

  if (lead.status !== "awaiting_review") {
    return NextResponse.json(
      { error: `Lead is not awaiting review (status=${lead.status})` },
      { status: 409 }
    )
  }

  const token = lead.reviewHookToken ?? reviewToken(leadId)

  // Try Workflow hook first; if no active hook (direct pipeline), continue locally.
  try {
    const { resumeHook } = await import("workflow/api")
    await resumeHook(token, parsed.data)
    return NextResponse.json({
      message: "Review submitted (workflow)",
      mode: "workflow",
      leadId,
      decision: parsed.data.decision,
    })
  } catch {
    const result = await continueAfterReviewDirect(leadId, parsed.data)
    return NextResponse.json({
      message: "Review applied (direct)",
      mode: "direct",
      leadId,
      decision: parsed.data.decision,
      status: result.status,
    })
  }
}
