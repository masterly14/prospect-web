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

/** Default delay before a lead re-enters the call queue after no_answer/callback. */
export function defaultRecallAt(
  outcome: CallOutcome,
  from: Date = new Date()
): Date | null {
  if (outcome !== "no_answer" && outcome !== "callback") return null
  // Same-day retry bias for cold-call desk (2h). UI can override.
  return new Date(from.getTime() + 2 * 60 * 60 * 1000)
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
  const nextCallAt = input.nextActionAt ?? defaultRecallAt(input.outcome)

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
        {
          outreachStatus: { in: ["callback", "no_answer"] },
          nextCallAt: null,
        },
      ],
      AND: [
        {
          OR: [{ phone: { not: null } }, { whatsapp: { not: null } }],
        },
      ],
    },
    orderBy: [
      { callAttemptCount: "asc" },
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
  const now = new Date()
  const [readyToCall, needsPhone, meetings, calledToday, waitingRecall] =
    await Promise.all([
      prisma.lead.count({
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
      }),
      prisma.lead.count({ where: { outreachStatus: "needs_phone" } }),
      prisma.lead.count({ where: { outreachStatus: "meeting_set" } }),
      prisma.callAttempt.count({
        where: {
          calledAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.lead.count({
        where: {
          outreachStatus: { in: ["no_answer", "callback"] },
          nextCallAt: { gt: now },
        },
      }),
    ])

  return { readyToCall, needsPhone, meetings, calledToday, waitingRecall }
}
