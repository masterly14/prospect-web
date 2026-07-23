import { z } from "zod"

const braveResponseSchema = z.object({
  web: z
    .object({
      results: z.array(
        z.object({
          title: z.string(),
          url: z.string().url(),
          description: z.string().optional().default(""),
          age: z.string().optional(),
          language: z.string().optional(),
        })
      ),
    })
    .optional(),
})

export type BraveSearchResult = {
  title: string
  url: string
  description: string
  age?: string
  language?: string
}

export type BraveSearchOptions = {
  count?: number
  country?: string
  searchLanguage?: string
  uiLanguage?: string
  signal?: AbortSignal
}

export async function searchBrave(
  query: string,
  apiKey: string,
  options: BraveSearchOptions = {}
): Promise<BraveSearchResult[]> {
  const url = new URL("https://api.search.brave.com/res/v1/web/search")
  url.searchParams.set("q", query)
  url.searchParams.set("country", options.country ?? "ALL")
  url.searchParams.set("search_lang", options.searchLanguage ?? "es")
  url.searchParams.set("ui_lang", options.uiLanguage ?? "es-ES")
  url.searchParams.set("count", String(Math.min(Math.max(options.count ?? 10, 1), 20)))

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip",
      "X-Subscription-Token": apiKey,
    },
    signal: options.signal,
  })

  if (!response.ok) {
    const retryAfter = response.headers.get("retry-after")
    const body = await response.text().catch(() => "")
    const detail = body ? `: ${body.slice(0, 300)}` : ""
    throw new Error(
      `Brave Search HTTP ${response.status}${retryAfter ? ` (retry-after: ${retryAfter})` : ""}${detail}`
    )
  }

  const parsed = braveResponseSchema.parse(await response.json())
  return parsed.web?.results ?? []
}
