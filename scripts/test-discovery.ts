import "dotenv/config"

import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import { searchBrave } from "../lib/discovery/brave"
import { discoveryExclusionReason } from "../lib/discovery/exclusions"
import { buildDiscoveryQueries } from "../lib/discovery/queries"
import { normalizeDomain, normalizeUrl } from "../lib/scraping/utils"

type RawResult = {
  city: string
  query: string
  rank: number
  title: string
  url: string
  description: string
  domain: string | null
  excludedReason: string | null
}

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

function exclusionReason(domain: string): string | null {
  return discoveryExclusionReason(domain)
}

function safeDomain(url: string): string | null {
  try {
    return normalizeDomain(url)
  } catch {
    return null
  }
}

async function main() {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY
  if (!apiKey) {
    throw new Error(
      "BRAVE_SEARCH_API_KEY is missing. Add it to .env.local or the shell environment."
    )
  }

  const maxQueries = readNumberArg("maxQueries", 8)
  const count = Math.min(readNumberArg("count", 10), 20)
  const queries = buildDiscoveryQueries().slice(0, maxQueries)
  const batchId = `local-${new Date().toISOString().replace(/[:.]/g, "-")}`
  const results: RawResult[] = []

  console.log(`\nDiscovery test batch: ${batchId}`)
  console.log(`Cities: Bogotá + Medellín | Queries: ${queries.length} | Results/query: ${count}\n`)

  for (const [queryIndex, item] of queries.entries()) {
    console.log(`[${queryIndex + 1}/${queries.length}] ${item.city}: ${item.query}`)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)

    try {
      const found = await searchBrave(item.query, apiKey, {
        count,
        signal: controller.signal,
      })

      found.forEach((result, index) => {
        const domain = safeDomain(result.url)
        results.push({
          city: item.city,
          query: item.query,
          rank: index + 1,
          title: result.title,
          url: normalizeUrl(result.url),
          description: result.description,
          domain,
          excludedReason: domain ? exclusionReason(domain) : "invalid_url",
        })
      })

      console.log(`  ${found.length} results`)
    } finally {
      clearTimeout(timeout)
    }
  }

  const eligible = results.filter((result) => !result.excludedReason && result.domain)
  const domains = new Map<
    string,
    {
      domain: string
      cities: Set<string>
      queries: Set<string>
      occurrences: number
      topRank: number
      sampleTitle: string
      sampleUrl: string
      sampleDescription: string
    }
  >()

  for (const result of eligible) {
    const domain = result.domain!
    const existing = domains.get(domain) ?? {
      domain,
      cities: new Set<string>(),
      queries: new Set<string>(),
      occurrences: 0,
      topRank: result.rank,
      sampleTitle: result.title,
      sampleUrl: result.url,
      sampleDescription: result.description,
    }
    existing.cities.add(result.city)
    existing.queries.add(result.query)
    existing.occurrences += 1
    existing.topRank = Math.min(existing.topRank, result.rank)
    domains.set(domain, existing)
  }

  const candidates = [...domains.values()]
    .map((item) => ({
      ...item,
      cities: [...item.cities],
      queries: [...item.queries],
    }))
    .sort(
      (a, b) =>
        b.cities.length - a.cities.length ||
        b.occurrences - a.occurrences ||
        a.topRank - b.topRank
    )

  const report = {
    batchId,
    createdAt: new Date().toISOString(),
    mode: "search-only",
    cities: ["Bogotá", "Medellín"],
    settings: { maxQueries, count },
    summary: {
      queriesExecuted: queries.length,
      rawResults: results.length,
      excludedResults: results.length - eligible.length,
      eligibleResults: eligible.length,
      uniqueCandidateDomains: candidates.length,
      repeatedCandidateDomains: candidates.filter((item) => item.occurrences > 1).length,
    },
    queries,
    candidates,
    rawResults: results,
  }

  const reportsDir = path.resolve("reports")
  await mkdir(reportsDir, { recursive: true })
  const reportPath = path.join(reportsDir, `${batchId}.json`)
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8")

  console.log("\nSummary")
  console.table(report.summary)
  console.log("\nTop candidate domains")
  console.table(
    candidates.slice(0, 20).map((item) => ({
      domain: item.domain,
      cities: item.cities.join(", "),
      occurrences: item.occurrences,
      topRank: item.topRank,
      title: item.sampleTitle.slice(0, 60),
    }))
  )
  console.log(`\nReport: ${reportPath}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
