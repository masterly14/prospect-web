import "dotenv/config"

import { runDiscoveryBatch } from "../lib/discovery/run-batch"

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

function hasFlag(name: string) {
  return process.argv.includes(`--${name}`)
}

async function main() {
  const promote = !hasFlag("search-only")
  const startPipeline = !hasFlag("no-pipeline")
  const requirePhone = hasFlag("require-phone")

  console.log("\nRunning discovery batch…")
  console.log({
    promote,
    startPipeline,
    requirePhone,
    maxQueries: readNumberArg("maxQueries", 16),
    count: readNumberArg("count", 10),
    maxPromote: readNumberArg("maxPromote", 15),
  })

  const result = await runDiscoveryBatch({
    maxQueries: readNumberArg("maxQueries", 16),
    count: readNumberArg("count", 10),
    maxPromote: readNumberArg("maxPromote", 15),
    promote,
    startPipeline,
    requirePhone,
  })

  console.log("\nSearch summary")
  console.table(result.summary)
  if (result.promotion) {
    console.log("\nPromotion summary")
    console.table(result.promotion)
  }
  console.log(`\nBatch: ${result.batchKey} (${result.batchId})`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
