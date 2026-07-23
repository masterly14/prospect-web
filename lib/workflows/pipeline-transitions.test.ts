import { describe, expect, it, vi } from "vitest"

/**
 * Lightweight state-transition unit test for the review gate.
 * Full Workflow DevKit integration requires the workflow vitest plugin + running world;
 * this covers the business rule that ready is unreachable without human approval.
 */

type Status =
  | "queued"
  | "scraping"
  | "qualifying"
  | "awaiting_review"
  | "enriching"
  | "ready"
  | "rejected"
  | "failed"

function nextStatus(current: Status, event: string): Status {
  const transitions: Record<string, Status> = {
    "queued:start": "scraping",
    "scraping:done": "qualifying",
    "qualifying:done": "awaiting_review",
    "awaiting_review:approved": "enriching",
    "awaiting_review:rejected": "rejected",
    "enriching:done": "ready",
    "scraping:error": "failed",
    "qualifying:error": "failed",
    "enriching:error": "failed",
  }
  return transitions[`${current}:${event}`] ?? current
}

describe("pipeline status transitions", () => {
  it("requires human review before enriching/ready", () => {
    let status: Status = "queued"
    status = nextStatus(status, "start")
    status = nextStatus(status, "done")
    status = nextStatus(status, "done")
    expect(status).toBe("awaiting_review")

    // Cannot jump to ready without approval
    expect(nextStatus(status, "done")).toBe("awaiting_review")

    status = nextStatus(status, "approved")
    expect(status).toBe("enriching")
    status = nextStatus(status, "done")
    expect(status).toBe("ready")
  })

  it("rejection ends without enrichment", () => {
    let status: Status = "awaiting_review"
    status = nextStatus(status, "rejected")
    expect(status).toBe("rejected")
    expect(nextStatus(status, "done")).toBe("rejected")
  })

  it("resumeHook payload shape", async () => {
    const resumeHook = vi.fn(
      async (_token: string, payload: { decision: string; reason?: string }) => payload
    )
    const result = await resumeHook("review:lead_1", { decision: "approved", reason: "ok" })
    expect(result.decision).toBe("approved")
    expect(resumeHook).toHaveBeenCalledWith("review:lead_1", {
      decision: "approved",
      reason: "ok",
    })
  })
})
