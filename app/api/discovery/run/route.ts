import { NextResponse } from "next/server"
import { z } from "zod"

import { runDiscoveryBatch } from "@/lib/discovery/run-batch"
import { prisma } from "@/lib/prisma"

const runSchema = z.object({
  maxQueries: z.number().int().min(1).max(64).optional(),
  count: z.number().int().min(1).max(20).optional(),
  maxPromote: z.number().int().min(1).max(80).optional(),
  startPipeline: z.boolean().optional(),
  requirePhone: z.boolean().optional(),
  promote: z.boolean().optional(),
})

export async function GET() {
  const batches = await prisma.discoveryBatch.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      _count: { select: { results: true, queries: true } },
    },
  })
  return NextResponse.json({ batches })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const parsed = runSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  try {
    const result = await runDiscoveryBatch(parsed.data)
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Discovery failed" },
      { status: 500 }
    )
  }
}
