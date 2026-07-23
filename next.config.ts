import type { NextConfig } from "next"
import { withWorkflow } from "workflow/next"

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright", "@prisma/client", "@prisma/adapter-neon"],
}

export default withWorkflow(nextConfig)
