import { NextResponse } from "next/server"
import { z } from "zod"

import { recordCallAttempt } from "@/lib/leads/outreach"
import { prisma } from "@/lib/prisma"

const callSchema = z.object({
  outcome: z.enum([
    "no_answer",
    "wrong_number",
    "gatekeeper",
    "pitched",
    "interested",
    "meeting_set",
    "not_icp",
    "competitor",
    "not_interested",
    "do_not_call",
    "callback",
  ]),
  objection: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  nextActionAt: z.string().datetime().optional(),
})

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  const { id } = await params
  const lead = await prisma.lead.findUnique({ where: { id } })
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 })
  }

  const body = await request.json().catch(() => ({}))
  const parsed = callSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const attempt = await recordCallAttempt({
    leadId: id,
    outcome: parsed.data.outcome,
    objection: parsed.data.objection,
    notes: parsed.data.notes,
    nextActionAt: parsed.data.nextActionAt
      ? new Date(parsed.data.nextActionAt)
      : undefined,
  })

  return NextResponse.json({ attempt }, { status: 201 })
}
