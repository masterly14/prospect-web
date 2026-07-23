-- AlterEnum
CREATE TYPE "LeadSource" AS ENUM ('seed', 'manual', 'discovery');

-- AlterTable Lead: CRM snapshot + source
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "source" "LeadSource" NOT NULL DEFAULT 'manual';
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "notes" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "latestScore" INTEGER;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "latestEsIcp" BOOLEAN;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "latestConfidence" "ConfidenceLevel";
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "evidenceValidated" BOOLEAN;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "ciudades" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "unidadesEstimadas" INTEGER;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "tieneCtaPropietarios" BOOLEAN;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "email" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "whatsapp" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "founderName" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "promptVersion" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "modelId" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "qualifiedAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "readyAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Lead_status_idx" ON "Lead"("status");
CREATE INDEX IF NOT EXISTS "Lead_latestScore_idx" ON "Lead"("latestScore");
CREATE INDEX IF NOT EXISTS "Lead_latestEsIcp_idx" ON "Lead"("latestEsIcp");
CREATE INDEX IF NOT EXISTS "Lead_source_idx" ON "Lead"("source");
CREATE INDEX IF NOT EXISTS "Lead_createdAt_idx" ON "Lead"("createdAt");

-- LeadNote
CREATE TABLE IF NOT EXISTS "LeadNote" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LeadNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "LeadNote_leadId_idx" ON "LeadNote"("leadId");

ALTER TABLE "LeadNote" DROP CONSTRAINT IF EXISTS "LeadNote_leadId_fkey";
ALTER TABLE "LeadNote" ADD CONSTRAINT "LeadNote_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Qualification: evidenceValidated + indexes
ALTER TABLE "Qualification" ADD COLUMN IF NOT EXISTS "evidenceValidated" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "Qualification_esIcp_idx" ON "Qualification"("esIcp");
CREATE INDEX IF NOT EXISTS "Qualification_score_idx" ON "Qualification"("score");

-- Discovery
CREATE TABLE IF NOT EXISTS "DiscoveryBatch" (
    "id" TEXT NOT NULL,
    "batchKey" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'search-only',
    "cities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "settings" JSONB,
    "summary" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscoveryBatch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "DiscoveryBatch_batchKey_key" ON "DiscoveryBatch"("batchKey");
CREATE INDEX IF NOT EXISTS "DiscoveryBatch_createdAt_idx" ON "DiscoveryBatch"("createdAt");

CREATE TABLE IF NOT EXISTS "DiscoveryQuery" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscoveryQuery_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DiscoveryQuery_batchId_idx" ON "DiscoveryQuery"("batchId");
CREATE INDEX IF NOT EXISTS "DiscoveryQuery_city_idx" ON "DiscoveryQuery"("city");

ALTER TABLE "DiscoveryQuery" DROP CONSTRAINT IF EXISTS "DiscoveryQuery_batchId_fkey";
ALTER TABLE "DiscoveryQuery" ADD CONSTRAINT "DiscoveryQuery_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "DiscoveryBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "DiscoveryResult" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "queryId" TEXT,
    "leadId" TEXT,
    "rank" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "domain" TEXT,
    "excludedReason" TEXT,
    "eligible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscoveryResult_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DiscoveryResult_batchId_idx" ON "DiscoveryResult"("batchId");
CREATE INDEX IF NOT EXISTS "DiscoveryResult_domain_idx" ON "DiscoveryResult"("domain");
CREATE INDEX IF NOT EXISTS "DiscoveryResult_eligible_idx" ON "DiscoveryResult"("eligible");
CREATE INDEX IF NOT EXISTS "DiscoveryResult_leadId_idx" ON "DiscoveryResult"("leadId");

ALTER TABLE "DiscoveryResult" DROP CONSTRAINT IF EXISTS "DiscoveryResult_batchId_fkey";
ALTER TABLE "DiscoveryResult" ADD CONSTRAINT "DiscoveryResult_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "DiscoveryBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiscoveryResult" DROP CONSTRAINT IF EXISTS "DiscoveryResult_queryId_fkey";
ALTER TABLE "DiscoveryResult" ADD CONSTRAINT "DiscoveryResult_queryId_fkey" FOREIGN KEY ("queryId") REFERENCES "DiscoveryQuery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "DiscoveryResult" DROP CONSTRAINT IF EXISTS "DiscoveryResult_leadId_fkey";
ALTER TABLE "DiscoveryResult" ADD CONSTRAINT "DiscoveryResult_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;
