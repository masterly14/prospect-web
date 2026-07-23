export type BrowserFetchResult = {
  finalUrl: string
  title: string | null
  metaDescription: string | null
  textContent: string
  hrefs: string[]
  html: string
}

export interface BrowserClient {
  fetchPage(url: string, timeoutMs: number): Promise<BrowserFetchResult>
  close(): Promise<void>
}

/**
 * Local Chromium via Playwright. Swap this implementation for a remote browser
 * provider later without changing the scrape pipeline.
 */
export async function createPlaywrightBrowserClient(): Promise<BrowserClient> {
  const { chromium } = await import("playwright")
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent:
      "RealStatePilotCRM/0.1 (+https://github.com/local; research crawler; respect robots.txt)",
    locale: "es-CO",
  })

  return {
    async fetchPage(url, timeoutMs) {
      const page = await context.newPage()
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: timeoutMs })
        await new Promise((resolve) => setTimeout(resolve, 250))

        const data = await page.evaluate(() => {
          const meta =
            document.querySelector('meta[name="description"]')?.getAttribute("content") ??
            document.querySelector('meta[property="og:description"]')?.getAttribute("content") ??
            null

          const clone = document.body.cloneNode(true) as HTMLElement
          for (const el of clone.querySelectorAll("script, style, noscript, svg, iframe")) {
            el.remove()
          }

          const anchors = Array.from(document.querySelectorAll("a[href]"))
            .map((a) => (a as HTMLAnchorElement).href)
            .filter(Boolean)

          return {
            title: document.title || null,
            metaDescription: meta,
            textContent: clone.innerText || "",
            hrefs: anchors,
            html: document.documentElement.outerHTML,
          }
        })

        return {
          finalUrl: page.url(),
          ...data,
        }
      } finally {
        await page.close()
      }
    },
    async close() {
      await context.close()
      await browser.close()
    },
  }
}
