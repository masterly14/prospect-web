import type { DiscoveryRawHit } from "@/lib/discovery/persist-batch"
import { searchBrave } from "@/lib/discovery/brave"
import { discoveryExclusionReason } from "@/lib/discovery/exclusions"
import { persistDiscoveryBatch } from "@/lib/discovery/persist-batch"
import { promoteDiscoveryBatch } from "@/lib/discovery/promote"
import { DISCOVERY_CITIES } from "@/lib/discovery/geography"
import { pickDiscoveryQueries } from "@/lib/discovery/queries"
import { normalizeDomain, normalizeUrl } from "@/lib/scraping/utils"

function safeDomain(url: string): string | null {
  try {
    return normalizeDomain(url)
  } catch {
    return null
  }
}

export type RunDiscoveryOptions = {
  maxQueries?: number
  count?: number
  maxPromote?: number
  startPipeline?: boolean
  requirePhone?: boolean
  promote?: boolean
}

export async function runDiscoveryBatch(options: RunDiscoveryOptions = {}) {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY
  if (!apiKey) {
    throw new Error("BRAVE_SEARCH_API_KEY is missing")
  }

  const maxQueries = options.maxQueries ?? 32
  const count = Math.min(options.count ?? 10, 20)
  const queries = pickDiscoveryQueries(maxQueries)
  const batchKey = `discovery-${new Date().toISOString().replace(/[:.]/g, "-")}`
  const hits: DiscoveryRawHit[] = []

  for (const item of queries) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)
    try {
      const found = await searchBrave(item.query, apiKey, {
        count,
        signal: controller.signal,
      })
      found.forEach((result, index) => {
        const domain = safeDomain(result.url)
        hits.push({
          city: item.city,
          template: item.template,
          query: item.query,
          rank: index + 1,
          title: result.title,
          url: normalizeUrl(result.url),
          description: result.description,
          domain,
          excludedReason: domain ? discoveryExclusionReason(domain) : "invalid_url",
        })
      })
    } finally {
      clearTimeout(timeout)
    }
  }

  const { batch, summary } = await persistDiscoveryBatch({
    batchKey,
    mode: options.promote === false ? "search-only" : "search+promote",
    cities: [...DISCOVERY_CITIES],
    settings: {
      maxQueries,
      count,
      maxPromote: options.maxPromote ?? 40,
      requirePhone: options.requirePhone ?? false,
    },
    hits,
  })

  let promotion = null
  if (options.promote !== false) {
    promotion = await promoteDiscoveryBatch(batch.id, {
      maxCandidates: options.maxPromote ?? 25,
      startPipeline: options.startPipeline ?? true,
      requirePhone: options.requirePhone ?? false,
    })
  }

  return { batchId: batch.id, batchKey, summary, promotion }
}
