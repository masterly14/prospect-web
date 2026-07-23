import { prisma } from "@/lib/prisma"
import { probeContact } from "@/lib/discovery/contact-probe"
import { normalizeUrl } from "@/lib/scraping/utils"

export type PromoteOptions = {
  /** Max unique domains to probe in this run */
  maxCandidates?: number
  /** Start durable pipeline after creating lead */
  startPipeline?: boolean
  /** Require phone/WhatsApp (otherwise enrichable email/contact also ok) */
  requirePhone?: boolean
}

/**
 * Probe eligible discovery domains and create leads only when contactable
 * (phone/WhatsApp) or enrichable (email / contact page).
 */
export async function promoteDiscoveryBatch(
  batchId: string,
  options: PromoteOptions = {}
) {
  const maxCandidates = options.maxCandidates ?? 25
  const requirePhone = options.requirePhone ?? false
  const startPipeline = options.startPipeline ?? true

  const results = await prisma.discoveryResult.findMany({
    where: {
      batchId,
      eligible: true,
      promoted: false,
      domain: { not: null },
      promotionSkipReason: null,
    },
    orderBy: [{ rank: "asc" }, { createdAt: "asc" }],
  })

  const byDomain = new Map<string, (typeof results)[number]>()
  for (const result of results) {
    if (!result.domain || byDomain.has(result.domain)) continue
    byDomain.set(result.domain, result)
  }

  const unique = [...byDomain.values()]
  const domains = unique.map((row) => row.domain!).filter(Boolean)
  const existingLeads =
    domains.length === 0
      ? []
      : await prisma.lead.findMany({
          where: { domain: { in: domains } },
          select: { id: true, domain: true },
        })
  const existingByDomain = new Map(existingLeads.map((lead) => [lead.domain, lead.id]))

  // Mark already-known domains without consuming the probe budget.
  const fresh: typeof unique = []
  let skippedExisting = 0
  for (const candidate of unique) {
    const domain = candidate.domain!
    const existingId = existingByDomain.get(domain)
    if (!existingId) {
      fresh.push(candidate)
      continue
    }
    await prisma.discoveryResult.updateMany({
      where: { batchId, domain },
      data: {
        leadId: existingId,
        promoted: true,
        promotionSkipReason: "already_exists",
        probedAt: new Date(),
      },
    })
    skippedExisting += 1
  }

  const candidates = fresh.slice(0, maxCandidates)
  const summary = {
    considered: candidates.length,
    promoted: 0,
    skippedNoContact: 0,
    skippedExisting,
    probeErrors: 0,
    pipelinesStarted: 0,
    pipelineErrors: 0,
  }

  for (const candidate of candidates) {
    const domain = candidate.domain!

    const probe = await probeContact(candidate.url)
    if (probe.error) summary.probeErrors += 1

    const shouldPromote = requirePhone
      ? probe.hasPhone
      : probe.hasPhone || probe.enrichable

    if (!shouldPromote) {
      await prisma.discoveryResult.updateMany({
        where: { batchId, domain },
        data: {
          promoted: false,
          promotionSkipReason: probe.error
            ? `probe_error:${probe.error.slice(0, 120)}`
            : "no_phone_not_enrichable",
          hasPhoneProbe: probe.hasPhone,
          enrichable: probe.enrichable,
          probedAt: new Date(),
        },
      })
      summary.skippedNoContact += 1
      continue
    }

    const seedUrl = normalizeUrl(candidate.url)
    const lead = await prisma.lead.create({
      data: {
        domain,
        seedUrl,
        companyName: candidate.title.slice(0, 120) || null,
        source: "discovery",
        status: "queued",
        phone: probe.phone,
        whatsapp: probe.whatsapp,
        email: probe.email,
        outreachStatus: "not_ready",
        notes: `Discovery batch ${batchId}`,
      },
    })

    await prisma.discoveryResult.updateMany({
      where: { batchId, domain },
      data: {
        leadId: lead.id,
        promoted: true,
        hasPhoneProbe: probe.hasPhone,
        enrichable: probe.enrichable,
        probedAt: new Date(),
        promotionSkipReason: null,
      },
    })
    summary.promoted += 1

    if (startPipeline) {
      try {
        const { start } = await import("workflow/api")
        const { leadPipelineWorkflow } = await import(
          "@/lib/workflows/lead-pipeline"
        )
        await start(leadPipelineWorkflow, [lead.id])
        summary.pipelinesStarted += 1
      } catch (error) {
        summary.pipelineErrors += 1
        console.warn(
          `[promote] lead ${lead.domain} created but pipeline not started:`,
          error instanceof Error ? error.message : error
        )
      }
    }
  }

  return summary
}
