import type { ConfidenceLevel, LeadStatus, PageType, Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import type { Enrichment, Qualification, ReviewDecision, ScrapeSnapshot } from "@/lib/agents/contracts"
import { hasCallableContact } from "@/lib/leads/outreach"

export async function updateLeadStatus(
  leadId: string,
  status: LeadStatus,
  extra?: { lastError?: string | null; reviewHookToken?: string | null }
) {
  if (status === "ready") {
    const lead = await prisma.lead.findUniqueOrThrow({ where: { id: leadId } })
    const callable = hasCallableContact(lead)
    const icpOk = lead.latestEsIcp !== false
    return prisma.lead.update({
      where: { id: leadId },
      data: {
        status,
        lastError: extra?.lastError === undefined ? undefined : extra.lastError,
        reviewHookToken:
          extra?.reviewHookToken === undefined ? undefined : extra.reviewHookToken,
        readyAt: new Date(),
        outreachStatus:
          callable && icpOk ? "queued_call" : callable ? "not_ready" : "needs_phone",
        nextCallAt: callable && icpOk ? new Date() : null,
      },
    })
  }

  return prisma.lead.update({
    where: { id: leadId },
    data: {
      status,
      lastError: extra?.lastError === undefined ? undefined : extra.lastError,
      reviewHookToken:
        extra?.reviewHookToken === undefined ? undefined : extra.reviewHookToken,
    },
  })
}

export async function recordWorkflowEvent(input: {
  leadId: string
  runId: string
  stage: string
  attempt?: number
  latencyMs?: number
  error?: string | null
  finished?: boolean
}) {
  return prisma.workflowRun.create({
    data: {
      leadId: input.leadId,
      runId: input.runId,
      stage: input.stage,
      attempt: input.attempt ?? 1,
      latencyMs: input.latencyMs,
      error: input.error ?? null,
      finishedAt: input.finished ? new Date() : null,
    },
  })
}

export async function persistScrapeSnapshot(leadId: string, snapshot: ScrapeSnapshot) {
  await prisma.$transaction(async (tx) => {
    for (const page of snapshot.pages) {
      const sourcePage = await tx.sourcePage.upsert({
        where: {
          leadId_url: {
            leadId,
            url: page.url,
          },
        },
        create: {
          leadId,
          url: page.url,
          pageType: page.pageType as PageType,
        },
        update: {
          pageType: page.pageType as PageType,
        },
      })

      await tx.scrapeSnapshot.upsert({
        where: {
          leadId_contentHash: {
            leadId,
            contentHash: page.contentHash,
          },
        },
        create: {
          leadId,
          sourcePageId: sourcePage.id,
          url: page.url,
          title: page.title,
          metaDescription: page.metaDescription,
          textContent: page.textContent,
          contentHash: page.contentHash,
          emails: page.emails,
          phones: page.phones,
          whatsapp: page.whatsapp,
          socialLinks: page.socialLinks as Prisma.InputJsonValue,
          error: page.error,
        },
        update: {
          sourcePageId: sourcePage.id,
          title: page.title,
          metaDescription: page.metaDescription,
          textContent: page.textContent,
          emails: page.emails,
          phones: page.phones,
          whatsapp: page.whatsapp,
          socialLinks: page.socialLinks as Prisma.InputJsonValue,
          error: page.error,
          scrapedAt: new Date(),
        },
      })
    }

    const emails = [...new Set(snapshot.pages.flatMap((page) => page.emails))]
    const phones = [...new Set(snapshot.pages.flatMap((page) => page.phones))]
    const whatsapp = snapshot.pages.map((page) => page.whatsapp).find(Boolean) ?? null

    await tx.lead.update({
      where: { id: leadId },
      data: {
        domain: snapshot.domain,
        seedUrl: snapshot.seedUrl,
        email: emails[0] ?? undefined,
        phone: phones[0] ?? undefined,
        whatsapp: whatsapp ?? undefined,
      },
    })
  })
}

export async function persistQualification(leadId: string, qualification: Qualification) {
  return prisma.$transaction(async (tx) => {
    const row = await tx.qualification.create({
      data: {
        leadId,
        esIcp: qualification.esIcp,
        score: qualification.score,
        unidadesEstimadas: qualification.unidadesEstimadas,
        ciudades: qualification.ciudades,
        tieneCtaPropietarios: qualification.tieneCtaPropietarios,
        evidencia: qualification.evidencia as unknown as Prisma.InputJsonValue,
        razonDescarte: qualification.razonDescarte,
        contactoEmail: qualification.contactoEmail,
        contactoTelefono: qualification.contactoTelefono,
        contactoWhatsapp: qualification.contactoWhatsapp,
        nivelConfianza: qualification.nivelConfianza as ConfidenceLevel,
        evidenceValidated: qualification.evidenceValidated,
        promptVersion: qualification.promptVersion,
        modelId: qualification.modelId,
        inputTokens: qualification.inputTokens,
        outputTokens: qualification.outputTokens,
      },
    })

    await tx.lead.update({
      where: { id: leadId },
      data: {
        latestScore: qualification.score,
        latestEsIcp: qualification.esIcp,
        latestConfidence: qualification.nivelConfianza as ConfidenceLevel,
        evidenceValidated: qualification.evidenceValidated,
        ciudades: qualification.ciudades,
        unidadesEstimadas: qualification.unidadesEstimadas,
        tieneCtaPropietarios: qualification.tieneCtaPropietarios,
        email: qualification.contactoEmail ?? undefined,
        phone: qualification.contactoTelefono ?? undefined,
        whatsapp: qualification.contactoWhatsapp ?? undefined,
        promptVersion: qualification.promptVersion,
        modelId: qualification.modelId,
        qualifiedAt: new Date(),
        // A failed ICP qualification must never remain in the call queue.
        outreachStatus: qualification.esIcp ? undefined : "not_ready",
        nextCallAt: qualification.esIcp ? undefined : null,
      },
    })

    return row
  })
}

export async function persistReview(leadId: string, decision: ReviewDecision) {
  return prisma.review.create({
    data: {
      leadId,
      decision: decision.decision,
      reason: decision.reason ?? null,
    },
  })
}

export async function persistEnrichment(leadId: string, enrichment: Enrichment) {
  return prisma.$transaction(async (tx) => {
    const row = await tx.enrichment.create({
      data: {
        leadId,
        founderName: enrichment.founderName,
        email: enrichment.email,
        phone: enrichment.phone,
        whatsapp: enrichment.whatsapp,
        socialLinks: enrichment.socialLinks as Prisma.InputJsonValue,
        source: enrichment.source,
      },
    })

    await tx.lead.update({
      where: { id: leadId },
      data: {
        founderName: enrichment.founderName ?? undefined,
        email: enrichment.email ?? undefined,
        phone: enrichment.phone ?? undefined,
        whatsapp: enrichment.whatsapp ?? undefined,
      },
    })

    return row
  })
}

export async function getLeadForPipeline(leadId: string) {
  return prisma.lead.findUniqueOrThrow({
    where: { id: leadId },
    include: {
      scrapeSnapshots: {
        orderBy: { scrapedAt: "desc" },
      },
      qualifications: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  })
}
