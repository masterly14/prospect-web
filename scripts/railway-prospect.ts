/**
 * Railway Cron entrypoint: discovery → scrape/qualify, then exit cleanly.
 * Railway skips the next cron if this process stays alive (open DB handles, etc.).
 */
import "dotenv/config"

import { runDiscoveryBatch } from "../lib/discovery/run-batch"
import { prisma } from "../lib/prisma"
import { processQueuedLeadsDirect } from "../lib/workflows/run-pipeline-direct"

function envInt(name: string, fallback: number) {
  const raw = process.env[name]
  if (!raw) return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer`)
  }
  return parsed
}

async function main() {
  const maxQueries = envInt("PROSPECT_MAX_QUERIES", 32)
  const count = envInt("PROSPECT_COUNT", 10)
  const maxPromote = envInt("PROSPECT_MAX_PROMOTE", 40)
  const processLimit = envInt("PROSPECT_PROCESS_LIMIT", 40)

  console.log("\n[railway-prospect] discovery…")
  console.log({ maxQueries, count, maxPromote })

  const discovery = await runDiscoveryBatch({
    maxQueries,
    count,
    maxPromote,
    promote: true,
    startPipeline: false,
    requirePhone: false,
  })
  console.log("[railway-prospect] discovery done", {
    batchId: discovery.batchId,
    batchKey: discovery.batchKey,
    summary: discovery.summary,
    promotion: discovery.promotion,
  })

  console.log("\n[railway-prospect] process queued…")
  const processed = await processQueuedLeadsDirect({
    limit: processLimit,
    source: "discovery",
  })
  console.log("[railway-prospect] process done", {
    processed: processed.processed,
    ok: processed.results.filter((item) => item.ok).length,
    failed: processed.results.filter((item) => !item.ok).length,
  })
}

main()
  .then(() => {
    process.exitCode = 0
  })
  .catch((error) => {
    console.error("[railway-prospect] failed", error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect().catch(() => undefined)
    // Force exit so Railway cron does not hang on stray handles.
    process.exit(process.exitCode ?? 0)
  })
