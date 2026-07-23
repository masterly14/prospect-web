import type { LeadSource, LeadStatus, Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"

export type LeadListFilters = {
  status?: LeadStatus | "all"
  source?: LeadSource | "all"
  icp?: "all" | "yes" | "no" | "unknown"
  q?: string
}

export async function getCrmStats() {
  const [
    total,
    byStatus,
    awaitingReview,
    ready,
    rejected,
    icpYes,
    readyToCall,
    needsPhone,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.lead.count({ where: { status: "awaiting_review" } }),
    prisma.lead.count({ where: { status: "ready" } }),
    prisma.lead.count({ where: { status: "rejected" } }),
    prisma.lead.count({ where: { latestEsIcp: true } }),
    prisma.lead.count({
      where: {
        outreachStatus: { in: ["queued_call", "callback", "no_answer"] },
        OR: [{ phone: { not: null } }, { whatsapp: { not: null } }],
      },
    }),
    prisma.lead.count({ where: { outreachStatus: "needs_phone" } }),
  ])

  return {
    total,
    awaitingReview,
    ready,
    rejected,
    icpYes,
    readyToCall,
    needsPhone,
    byStatus: Object.fromEntries(byStatus.map((row) => [row.status, row._count._all])),
  }
}

export async function listLeads(filters: LeadListFilters = {}) {
  const where: Prisma.LeadWhereInput = {}

  if (filters.status && filters.status !== "all") {
    where.status = filters.status
  }

  if (filters.source && filters.source !== "all") {
    where.source = filters.source
  }

  if (filters.icp === "yes") where.latestEsIcp = true
  if (filters.icp === "no") where.latestEsIcp = false
  if (filters.icp === "unknown") where.latestEsIcp = null

  if (filters.q?.trim()) {
    const q = filters.q.trim()
    where.OR = [
      { domain: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { founderName: { contains: q, mode: "insensitive" } },
    ]
  }

  return prisma.lead.findMany({
    where,
    orderBy: [{ latestScore: "desc" }, { updatedAt: "desc" }],
    include: {
      qualifications: { orderBy: { createdAt: "desc" }, take: 1 },
      enrichments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  })
}

export async function getLeadDetail(id: string) {
  return prisma.lead.findUnique({
    where: { id },
    include: {
      sourcePages: { orderBy: { createdAt: "asc" } },
      scrapeSnapshots: { orderBy: { scrapedAt: "desc" } },
      qualifications: { orderBy: { createdAt: "desc" }, take: 3 },
      reviews: { orderBy: { reviewedAt: "desc" }, take: 10 },
      enrichments: { orderBy: { createdAt: "desc" }, take: 1 },
      workflowRuns: { orderBy: { startedAt: "desc" }, take: 20 },
      leadNotes: { orderBy: { createdAt: "desc" }, take: 20 },
      discoveryResults: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { batch: true, query: true },
      },
      callAttempts: { orderBy: { calledAt: "desc" }, take: 20 },
    },
  })
}
