import "dotenv/config"

import { prisma } from "../lib/prisma"
import { runLeadPipelineDirect } from "../lib/workflows/run-pipeline-direct"

async function main() {
  const domain = process.argv[2]
  if (!domain) throw new Error("Usage: tsx scripts/requalify-domain.ts <domain>")

  const lead = await prisma.lead.findUnique({ where: { domain } })
  if (!lead) throw new Error(`Lead not found: ${domain}`)

  const result = await runLeadPipelineDirect(lead.id)
  console.log({
    domain,
    esIcp: result.qualification.esIcp,
    score: result.qualification.score,
    confidence: result.qualification.nivelConfianza,
    reason: result.qualification.razonDescarte,
    status: result.status,
  })
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
