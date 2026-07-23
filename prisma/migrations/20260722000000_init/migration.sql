-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('queued', 'scraping', 'qualifying', 'awaiting_review', 'enriching', 'ready', 'rejected', 'failed');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('alta', 'media', 'baja');

-- CreateEnum
CREATE TYPE "ReviewDecisionType" AS ENUM ('approved', 'rejected');

-- CreateEnum
CREATE TYPE "PageType" AS ENUM ('home', 'about', 'services', 'owners', 'contact', 'other');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "seedUrl" TEXT NOT NULL,
    "companyName" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'queued',
    "lastError" TEXT,
    "reviewHookToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourcePage" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pageType" "PageType" NOT NULL DEFAULT 'other',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SourcePage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScrapeSnapshot" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "sourcePageId" TEXT,
    "url" TEXT NOT NULL,
    "title" TEXT,
    "metaDescription" TEXT,
    "textContent" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "emails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "phones" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "whatsapp" TEXT,
    "socialLinks" JSONB,
    "error" TEXT,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScrapeSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Qualification" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "esIcp" BOOLEAN NOT NULL,
    "score" INTEGER NOT NULL,
    "unidadesEstimadas" INTEGER,
    "ciudades" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tieneCtaPropietarios" BOOLEAN NOT NULL,
    "evidencia" JSONB NOT NULL,
    "razonDescarte" TEXT,
    "contactoEmail" TEXT,
    "contactoTelefono" TEXT,
    "contactoWhatsapp" TEXT,
    "nivelConfianza" "ConfidenceLevel" NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Qualification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "decision" "ReviewDecisionType" NOT NULL,
    "reason" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Enrichment" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "founderName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "socialLinks" JSONB,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Enrichment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkflowRun" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "latencyMs" INTEGER,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "WorkflowRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Lead_domain_key" ON "Lead"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_reviewHookToken_key" ON "Lead"("reviewHookToken");

-- CreateIndex
CREATE INDEX "SourcePage_leadId_idx" ON "SourcePage"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "SourcePage_leadId_url_key" ON "SourcePage"("leadId", "url");

-- CreateIndex
CREATE INDEX "ScrapeSnapshot_leadId_idx" ON "ScrapeSnapshot"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "ScrapeSnapshot_leadId_contentHash_key" ON "ScrapeSnapshot"("leadId", "contentHash");

-- CreateIndex
CREATE INDEX "Qualification_leadId_idx" ON "Qualification"("leadId");

-- CreateIndex
CREATE INDEX "Review_leadId_idx" ON "Review"("leadId");

-- CreateIndex
CREATE INDEX "Enrichment_leadId_idx" ON "Enrichment"("leadId");

-- CreateIndex
CREATE INDEX "WorkflowRun_leadId_idx" ON "WorkflowRun"("leadId");

-- CreateIndex
CREATE INDEX "WorkflowRun_runId_idx" ON "WorkflowRun"("runId");

-- AddForeignKey
ALTER TABLE "SourcePage" ADD CONSTRAINT "SourcePage_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScrapeSnapshot" ADD CONSTRAINT "ScrapeSnapshot_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScrapeSnapshot" ADD CONSTRAINT "ScrapeSnapshot_sourcePageId_fkey" FOREIGN KEY ("sourcePageId") REFERENCES "SourcePage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Qualification" ADD CONSTRAINT "Qualification_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrichment" ADD CONSTRAINT "Enrichment_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowRun" ADD CONSTRAINT "WorkflowRun_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

