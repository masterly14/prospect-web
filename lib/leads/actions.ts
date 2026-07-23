"use server"

import { getLeadDetail } from "./queries"

export async function getLeadDetailAction(id: string) {
  return getLeadDetail(id)
}