import { enrichFromSnapshot } from "@/lib/agents/enricher"
import { qualifyLead } from "@/lib/agents/qualifier"
import type { ReviewDecision, ScrapePageResult, ScrapeSnapshot } from "@/lib/agents/contracts"
import {
  getLeadForPipeline,
  persistEnrichment,
  persistQualification,
  persistReview,
  persistScrapeSnapshot,
  recordWorkflowEvent,
  updateLeadStatus,
} from "@/lib/leads/persist"
import { scrapeSite } from "@/lib/scraping/scrape-site"
import { prisma } from "@/lib/prisma"

function snapshotFromDbLead(
  lead: Awaited<ReturnType<typeof getLeadForPipeline>>
): ScrapeSnapshot {
  const pages: ScrapePageResult[] = lead.scrapeSnapshots.map((page) => ({
    url: page.url,
    pageType: "other",
    title: page.title,
    metaDescription: page.metaDescription,
    textContent: page.textContent,
    contentHash: page.contentHash,
    emails: page.emails,
    phones: page.phones,
    whatsapp: page.whatsapp,
    socialLinks: (page.socialLinks as Record<string, string>) ?? {},
    error: page.error,
  }))

  return {
    domain: lead.domain,
    seedUrl: lead.seedUrl,
    pages,
    combinedText: pages.map((page) => page.textContent).join("\n\n"),
    scrapedAt: (lead.scrapeSnapshots[0]?.scrapedAt ?? new Date()).toISOString(),
  }
}

/**
 * Local/CLI pipeline without Workflow DevKit.
 * scrape → qualify → awaiting_review
 */
export async function runLeadPipelineDirect(leadId: string) {
  const runId = `direct-${new Date().toISOString()}`

  await updateLeadStatus(leadId, "scraping", { lastError: null })
  await recordWorkflowEvent({ leadId, runId, stage: "scraping" })
  const startedScrape = Date.now()

  try {
    const lead = await getLeadForPipeline(leadId)
    const snapshot = await scrapeSite(lead.seedUrl)
    await persistScrapeSnapshot(leadId, snapshot)
    await recordWorkflowEvent({
      leadId,
      runId,
      stage: "scraping_done",
      latencyMs: Date.now() - startedScrape,
      finished: true,
    })

    await updateLeadStatus(leadId, "qualifying", { lastError: null })
    await recordWorkflowEvent({ leadId, runId, stage: "qualifying" })
    const startedQualify = Date.now()

    const qualification = await qualifyLead(snapshot)
    await persistQualification(leadId, qualification)
    await recordWorkflowEvent({
      leadId,
      runId,
      stage: "qualifying_done",
      latencyMs: Date.now() - startedQualify,
      finished: true,
    })

    await updateLeadStatus(leadId, "awaiting_review", {
      lastError: null,
      reviewHookToken: `review:${leadId}`,
    })

    return {
      leadId,
      status: "awaiting_review" as const,
      qualification,
      runId,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pipeline failed"
    await updateLeadStatus(leadId, "failed", { lastError: message })
    await recordWorkflowEvent({
      leadId,
      runId,
      stage: "failed",
      error: message,
      finished: true,
    })
    throw error
  }
}

export async function continueAfterReviewDirect(
  leadId: string,
  decision: ReviewDecision
) {
  const runId = `direct-review-${new Date().toISOString()}`
  await persistReview(leadId, decision)

  if (decision.decision === "rejected") {
    await updateLeadStatus(leadId, "rejected", {
      lastError: null,
      reviewHookToken: null,
    })
    return { leadId, status: "rejected" as const }
  }

  await updateLeadStatus(leadId, "enriching", { lastError: null })
  await recordWorkflowEvent({ leadId, runId, stage: "enriching" })
  const started = Date.now()

  const lead = await getLeadForPipeline(leadId)
  if (lead.scrapeSnapshots.length === 0) {
    throw new Error("No scrape snapshot available for enrichment")
  }

  const enrichment = enrichFromSnapshot(snapshotFromDbLead(lead))
  await persistEnrichment(leadId, enrichment)
  await updateLeadStatus(leadId, "ready", {
    lastError: null,
    reviewHookToken: null,
  })
  await recordWorkflowEvent({
    leadId,
    runId,
    stage: "enriching_done",
    latencyMs: Date.now() - started,
    finished: true,
  })

  return { leadId, status: "ready" as const, enrichment }
}

export async function processQueuedLeadsDirect(options?: {
  limit?: number
  source?: "discovery" | "manual" | "seed"
}) {
  const limit = options?.limit ?? 20
  const leads = await prisma.lead.findMany({
    where: {
      status: { in: ["queued", "failed"] },
      ...(options?.source ? { source: options.source } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true, domain: true },
  })

  const results = []
  for (const lead of leads) {
    try {
      const result = await runLeadPipelineDirect(lead.id)
      results.push({
        domain: lead.domain,
        ok: true,
        status: result.status,
        score: result.qualification.score,
        esIcp: result.qualification.esIcp,
      })
      console.log(
        `✓ ${lead.domain} → score=${result.qualification.score} icp=${result.qualification.esIcp}`
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "failed"
      results.push({ domain: lead.domain, ok: false, error: message })
      console.error(`✗ ${lead.domain}: ${message}`)
    }
  }

  return { processed: results.length, results }
}
