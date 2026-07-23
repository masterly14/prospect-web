import { createHook, FatalError, getWorkflowMetadata } from "workflow"
import { enrichFromSnapshot } from "@/lib/agents/enricher"
import { qualifyLead } from "@/lib/agents/qualifier"
import type { ReviewDecision, ScrapeSnapshot } from "@/lib/agents/contracts"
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

function reviewToken(leadId: string) {
  return `review:${leadId}`
}

async function scrapeLeadStep(leadId: string) {
  "use step"

  const started = Date.now()
  const { workflowRunId } = getWorkflowMetadata()

  try {
    await updateLeadStatus(leadId, "scraping", { lastError: null })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "scraping",
    })

    const lead = await getLeadForPipeline(leadId)
    const snapshot = await scrapeSite(lead.seedUrl)
    await persistScrapeSnapshot(leadId, snapshot)

    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "scraping_done",
      latencyMs: Date.now() - started,
      finished: true,
    })

    return snapshot
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scrape failed"
    await updateLeadStatus(leadId, "failed", { lastError: message })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "scraping",
      latencyMs: Date.now() - started,
      error: message,
      finished: true,
    })
    throw new FatalError(message)
  }
}

async function qualifyLeadStep(leadId: string, snapshot: ScrapeSnapshot) {
  "use step"

  const started = Date.now()
  const { workflowRunId } = getWorkflowMetadata()

  try {
    await updateLeadStatus(leadId, "qualifying", { lastError: null })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "qualifying",
    })

    const qualification = await qualifyLead(snapshot)
    await persistQualification(leadId, qualification)

    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "qualifying_done",
      latencyMs: Date.now() - started,
      finished: true,
    })

    return qualification
  } catch (error) {
    const message = error instanceof Error ? error.message : "Qualification failed"
    await updateLeadStatus(leadId, "failed", { lastError: message })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "qualifying",
      latencyMs: Date.now() - started,
      error: message,
      finished: true,
    })
    throw new FatalError(message)
  }
}

async function markAwaitingReviewStep(leadId: string) {
  "use step"

  const token = reviewToken(leadId)
  await updateLeadStatus(leadId, "awaiting_review", {
    lastError: null,
    reviewHookToken: token,
  })
  return token
}

async function applyReviewStep(leadId: string, decision: ReviewDecision) {
  "use step"

  await persistReview(leadId, decision)

  if (decision.decision === "rejected") {
    await updateLeadStatus(leadId, "rejected", {
      lastError: null,
      reviewHookToken: null,
    })
    return { status: "rejected" as const }
  }

  return { status: "approved" as const }
}

async function enrichLeadStep(leadId: string, snapshot: ScrapeSnapshot) {
  "use step"

  const started = Date.now()
  const { workflowRunId } = getWorkflowMetadata()

  try {
    await updateLeadStatus(leadId, "enriching", { lastError: null })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "enriching",
    })

    const enrichment = enrichFromSnapshot(snapshot)
    await persistEnrichment(leadId, enrichment)
    await updateLeadStatus(leadId, "ready", {
      lastError: null,
      reviewHookToken: null,
    })

    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "enriching_done",
      latencyMs: Date.now() - started,
      finished: true,
    })

    return enrichment
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enrichment failed"
    await updateLeadStatus(leadId, "failed", { lastError: message })
    await recordWorkflowEvent({
      leadId,
      runId: workflowRunId,
      stage: "enriching",
      latencyMs: Date.now() - started,
      error: message,
      finished: true,
    })
    throw new FatalError(message)
  }
}

/**
 * Durable lead pipeline: scrape → qualify → human review (always) → enrich.
 * Calibration mode: 100% of leads pause for human review.
 */
export async function leadPipelineWorkflow(leadId: string) {
  "use workflow"

  const snapshot = await scrapeLeadStep(leadId)
  await qualifyLeadStep(leadId, snapshot)

  const token = await markAwaitingReviewStep(leadId)
  using hook = createHook<ReviewDecision>({ token })
  const decision = await hook

  const reviewResult = await applyReviewStep(leadId, decision)
  if (reviewResult.status === "rejected") {
    return { leadId, status: "rejected" as const }
  }

  await enrichLeadStep(leadId, snapshot)
  return { leadId, status: "ready" as const }
}

export { reviewToken }
