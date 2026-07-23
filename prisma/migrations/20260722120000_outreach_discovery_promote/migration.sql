-- Outreach / cold call
CREATE TYPE "OutreachStatus" AS ENUM ('not_ready', 'needs_phone', 'queued_call', 'called', 'connected', 'meeting_set', 'not_interested', 'wrong_number', 'no_answer', 'do_not_call', 'callback');
CREATE TYPE "CallOutcome" AS ENUM ('no_answer', 'wrong_number', 'gatekeeper', 'pitched', 'interested', 'meeting_set', 'not_icp', 'competitor', 'not_interested', 'do_not_call', 'callback');

ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "outreachStatus" "OutreachStatus" NOT NULL DEFAULT 'not_ready';
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "nextCallAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "lastCalledAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "callAttemptCount" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "Lead_outreachStatus_idx" ON "Lead"("outreachStatus");
CREATE INDEX IF NOT EXISTS "Lead_nextCallAt_idx" ON "Lead"("nextCallAt");

CREATE TABLE IF NOT EXISTS "CallAttempt" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "outcome" "CallOutcome" NOT NULL,
    "objection" TEXT,
    "notes" TEXT,
    "nextActionAt" TIMESTAMP(3),
    "calledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CallAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CallAttempt_leadId_idx" ON "CallAttempt"("leadId");
CREATE INDEX IF NOT EXISTS "CallAttempt_outcome_idx" ON "CallAttempt"("outcome");
CREATE INDEX IF NOT EXISTS "CallAttempt_calledAt_idx" ON "CallAttempt"("calledAt");

ALTER TABLE "CallAttempt" DROP CONSTRAINT IF EXISTS "CallAttempt_leadId_fkey";
ALTER TABLE "CallAttempt" ADD CONSTRAINT "CallAttempt_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Discovery promotion fields
ALTER TABLE "DiscoveryResult" ADD COLUMN IF NOT EXISTS "promoted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "DiscoveryResult" ADD COLUMN IF NOT EXISTS "promotionSkipReason" TEXT;
ALTER TABLE "DiscoveryResult" ADD COLUMN IF NOT EXISTS "hasPhoneProbe" BOOLEAN;
ALTER TABLE "DiscoveryResult" ADD COLUMN IF NOT EXISTS "enrichable" BOOLEAN;
ALTER TABLE "DiscoveryResult" ADD COLUMN IF NOT EXISTS "probedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "DiscoveryResult_promoted_idx" ON "DiscoveryResult"("promoted");
