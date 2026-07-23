import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import { PrismaNeon } from "@prisma/adapter-neon"
import { neonConfig } from "@neondatabase/serverless"
import ws from "ws"
import { normalizeDomain, normalizeUrl } from "../lib/scraping/utils"

neonConfig.webSocketConstructor = ws

const SEED_LEADS = [
  {
    companyName: "SpotHost",
    seedUrl: "https://spothostrental.com",
  },
  {
    companyName: "Cozy Apartments SAS",
    seedUrl: "https://cozyapartments.com.co",
  },
]

async function main() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to seed")
  }

  const adapter = new PrismaNeon({ connectionString })
  const prisma = new PrismaClient({ adapter })

  try {
    for (const seed of SEED_LEADS) {
      const seedUrl = normalizeUrl(seed.seedUrl)
      const domain = normalizeDomain(seedUrl)

      await prisma.lead.upsert({
        where: { domain },
        create: {
          domain,
          seedUrl,
          companyName: seed.companyName,
          status: "queued",
          source: "seed",
        },
        update: {
          seedUrl,
          companyName: seed.companyName,
          source: "seed",
        },
      })

      console.log(`Seeded lead: ${domain}`)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
