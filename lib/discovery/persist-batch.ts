import type { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"

export type DiscoveryRawHit = {
  city: string
  template: string
  query: string
  rank: number
  title: string
  url: string
  description: string
  domain: string | null
  excludedReason: string | null
}

export async function persistDiscoveryBatch(input: {
  batchKey: string
  mode?: string
  cities: string[]
  settings?: Prisma.InputJsonValue
  hits: DiscoveryRawHit[]
}) {
  const eligible = input.hits.filter((hit) => !hit.excludedReason && hit.domain)
  const uniqueDomains = new Set(eligible.map((hit) => hit.domain!))

  const summary = {
    queriesExecuted: new Set(input.hits.map((hit) => hit.query)).size,
    rawResults: input.hits.length,
    excludedResults: input.hits.length - eligible.length,
    eligibleResults: eligible.length,
    uniqueCandidateDomains: uniqueDomains.size,
  }

  // Neon serverless: avoid long interactive transactions (they expire mid-loop).
  const batch = await prisma.discoveryBatch.create({
    data: {
      batchKey: input.batchKey,
      mode: input.mode ?? "search-only",
      cities: input.cities,
      settings: input.settings,
      summary,
    },
  })

  const uniqueQueries = new Map<
    string,
    { city: string; template: string; query: string; resultCount: number }
  >()
  for (const hit of input.hits) {
    const key = `${hit.city}::${hit.query}`
    if (uniqueQueries.has(key)) continue
    uniqueQueries.set(key, {
      city: hit.city,
      template: hit.template,
      query: hit.query,
      resultCount: input.hits.filter((item) => item.query === hit.query).length,
    })
  }

  await prisma.discoveryQuery.createMany({
    data: [...uniqueQueries.values()].map((item) => ({
      batchId: batch.id,
      city: item.city,
      template: item.template,
      query: item.query,
      resultCount: item.resultCount,
    })),
  })

  const queryRows = await prisma.discoveryQuery.findMany({
    where: { batchId: batch.id },
    select: { id: true, city: true, query: true },
  })
  const queryIdByKey = new Map(
    queryRows.map((row) => [`${row.city}::${row.query}`, row.id] as const)
  )

  const resultRows = input.hits.map((hit) => ({
    batchId: batch.id,
    queryId: queryIdByKey.get(`${hit.city}::${hit.query}`) ?? null,
    rank: hit.rank,
    title: hit.title,
    url: hit.url,
    description: hit.description,
    domain: hit.domain,
    excludedReason: hit.excludedReason,
    eligible: !hit.excludedReason && Boolean(hit.domain),
  }))

  // Chunk createMany to keep payloads small on serverless drivers.
  const chunkSize = 50
  for (let i = 0; i < resultRows.length; i += chunkSize) {
    await prisma.discoveryResult.createMany({
      data: resultRows.slice(i, i + chunkSize),
    })
  }

  return { batch, summary }
}
