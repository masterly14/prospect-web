import "dotenv/config"

import { prisma } from "../lib/prisma"
import { processQueuedLeadsDirect } from "../lib/workflows/run-pipeline-direct"

function readNumberArg(name: string, fallback: number) {
  const prefix = `--${name}=`
  const raw = process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length)
  if (!raw) return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`--${name} must be a positive integer`)
  }
  return parsed
}

async function main() {
  const limit = readNumberArg("limit", 20)
  const sourceArg = process.argv.find((arg) => arg.startsWith("--source="))?.slice(9) as
    | "discovery"
    | "manual"
    | "seed"
    | undefined

  const pending = await prisma.lead.count({
    where: {
      status: { in: ["queued", "failed"] },
      ...(sourceArg ? { source: sourceArg } : {}),
    },
  })
  const awaiting = await prisma.lead.count({
    where: {
      status: "awaiting_review",
      ...(sourceArg ? { source: sourceArg } : {}),
    },
  })

  console.log(`\nProcessing up to ${limit} queued leads through scrape → qualify…`)
  console.log(
    `Pending queued/failed${sourceArg ? ` (${sourceArg})` : ""}: ${pending} | awaiting_review: ${awaiting}\n`
  )

  if (pending === 0) {
    console.log(
      awaiting > 0
        ? "Nada que procesar: los leads ya pasaron por scrape→qualify.\nRevísalos en /review (Aprobar / Descartar)."
        : "Nada que procesar: no hay leads en queued/failed. Corre npm run discovery:run primero."
    )
    return
  }

  const summary = await processQueuedLeadsDirect({
    limit,
    source: sourceArg,
  })
  console.log("\nDone")
  console.table({
    processed: summary.processed,
    ok: summary.results.filter((item) => item.ok).length,
    failed: summary.results.filter((item) => !item.ok).length,
  })
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
