import "dotenv/config"

import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import { qualifyLead } from "../lib/agents/qualifier"
import { scrapeSite } from "../lib/scraping/scrape-site"

const TARGETS = [
  {
    label: "cozy-positive",
    url: "https://www.cozyapartments.com.co",
    expectedIcp: true,
  },
  {
    label: "amoblados-marketplace-negative",
    url: "https://amobladosenmedellin.com",
    expectedIcp: false,
  },
] as const

async function main() {
  const batchId = `qualify-${new Date().toISOString().replace(/[:.]/g, "-")}`
  const results = []

  console.log(`\nQualification depth test: ${batchId}\n`)

  for (const target of TARGETS) {
    console.log(`→ Scraping ${target.url}`)
    const snapshot = await scrapeSite(target.url, {
      maxPages: 6,
      timeoutMs: 45_000,
    })
    console.log(
      `  pages=${snapshot.pages.length} chars=${snapshot.combinedText.length}`
    )

    console.log(`→ Qualifying ${target.label}`)
    const qualification = await qualifyLead(snapshot)

    const pass = qualification.esIcp === target.expectedIcp
    results.push({
      label: target.label,
      url: target.url,
      expectedIcp: target.expectedIcp,
      pass,
      domain: snapshot.domain,
      pagesScraped: snapshot.pages.map((page) => ({
        url: page.url,
        pageType: page.pageType,
        title: page.title,
        chars: page.textContent.length,
      })),
      qualification,
    })

    console.log(
      `  esIcp=${qualification.esIcp} score=${qualification.score} conf=${qualification.nivelConfianza} expected=${target.expectedIcp} → ${pass ? "PASS" : "FAIL"}`
    )
    if (qualification.razonDescarte) {
      console.log(`  reason: ${qualification.razonDescarte}`)
    }
    console.log(
      `  evidence: ${qualification.evidencia
        .slice(0, 3)
        .map((item) => `[${item.signal}] ${item.quote.slice(0, 80)}`)
        .join(" | ")}`
    )
    console.log("")
  }

  const report = {
    batchId,
    createdAt: new Date().toISOString(),
    mode: "scrape+qualify",
    promptVersion: results[0]?.qualification.promptVersion ?? null,
    summary: {
      total: results.length,
      passed: results.filter((item) => item.pass).length,
      failed: results.filter((item) => !item.pass).length,
    },
    results,
  }

  const reportsDir = path.resolve("reports")
  await mkdir(reportsDir, { recursive: true })
  const reportPath = path.join(reportsDir, `${batchId}.json`)
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8")

  console.log("Summary")
  console.table(report.summary)
  console.log(`Report: ${reportPath}`)

  if (report.summary.failed > 0) process.exitCode = 1
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
