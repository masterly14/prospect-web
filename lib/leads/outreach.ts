import type { CallOutcome, OutreachStatus } from "@prisma/client"

import { prisma } from "@/lib/prisma"

const OUTCOME_TO_OUTREACH: Record<CallOutcome, OutreachStatus> = {
  no_answer: "no_answer",
  wrong_number: "wrong_number",
  gatekeeper: "called",
  pitched: "connected",
  interested: "connected",
  meeting_set: "meeting_set",
  not_icp: "not_interested",
  competitor: "not_interested",
  not_interested: "not_interested",
  do_not_call: "do_not_call",
  callback: "callback",
}

export function hasCallableContact(input: {
  phone?: string | null
  whatsapp?: string | null
}) {
  return Boolean(input.phone?.trim() || input.whatsapp?.trim())
}

export async function syncOutreachAfterReady(leadId: string) {
  const lead = await prisma.lead.findUniqueOrThrow({ where: { id: leadId } })
  const callable = hasCallableContact(lead)

  return prisma.lead.update({
    where: { id: leadId },
    data: {
      outreachStatus: callable ? "queued_call" : "needs_phone",
      nextCallAt: callable ? new Date() : null,
    },
  })
}

export async function recordCallAttempt(input: {
  leadId: string
  outcome: CallOutcome
  objection?: string | null
  notes?: string | null
  nextActionAt?: Date | null
}) {
  const outreachStatus = OUTCOME_TO_OUTREACH[input.outcome]
  const nextCallAt =
    input.outcome === "callback" || input.outcome === "no_answer"
      ? (input.nextActionAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000))
      : input.nextActionAt ?? null

  return prisma.$transaction(async (tx) => {
    const attempt = await tx.callAttempt.create({
      data: {
        leadId: input.leadId,
        outcome: input.outcome,
        objection: input.objection ?? null,
        notes: input.notes ?? null,
        nextActionAt: nextCallAt,
      },
    })

    await tx.lead.update({
      where: { id: input.leadId },
      data: {
        outreachStatus,
        lastCalledAt: new Date(),
        nextCallAt,
        callAttemptCount: { increment: 1 },
      },
    })

    return attempt
  })
}

export async function listCallQueue() {
  const now = new Date()
  return prisma.lead.findMany({
    where: {
      status: "ready",
      latestEsIcp: true,
      OR: [
        { outreachStatus: "queued_call" },
        { outreachStatus: "callback", nextCallAt: { lte: now } },
        { outreachStatus: "no_answer", nextCallAt: { lte: now } },
      ],
      AND: [
        {
          OR: [{ phone: { not: null } }, { whatsapp: { not: null } }],
        },
      ],
    },
    orderBy: [
      { latestScore: "desc" },
      { nextCallAt: "asc" },
      { updatedAt: "desc" },
    ],
    include: {
      callAttempts: { orderBy: { calledAt: "desc" }, take: 3 },
      qualifications: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  })
}

export async function getCallDeskStats() {
  const [readyToCall, needsPhone, meetings, calledToday] = await Promise.all([
    prisma.lead.count({
      where: {
        outreachStatus: { in: ["queued_call", "callback", "no_answer"] },
        OR: [{ phone: { not: null } }, { whatsapp: { not: null } }],
      },
    }),
    prisma.lead.count({ where: { outreachStatus: "needs_phone" } }),
    prisma.lead.count({ where: { outreachStatus: "meeting_set" } }),
    prisma.callAttempt.count({
      where: {
        calledAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    }),
  ])

  return { readyToCall, needsPhone, meetings, calledToday }
}
