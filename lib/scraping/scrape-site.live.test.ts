/**
 * Optional live scrape smoke test for the two seed URLs.
 * Excluded from default `npm test`. Run with:
 *   npx vitest run lib/scraping/scrape-site.live.test.ts
 */
import { describe, expect, it } from "vitest"
import { scrapeSite } from "@/lib/scraping/scrape-site"

const LIVE = process.env.RUN_LIVE_SCRAPE === "1"

describe.skipIf(!LIVE)("live scrape (optional)", () => {
  it(
    "scrapes SpotHost home text",
    async () => {
      const snapshot = await scrapeSite("https://spothostrental.com", {
        maxPages: 2,
        timeoutMs: 45000,
      })
      expect(snapshot.domain).toBe("spothostrental.com")
      expect(snapshot.pages.length).toBeGreaterThan(0)
      expect(snapshot.combinedText.length).toBeGreaterThan(100)
    },
    90_000
  )
})
