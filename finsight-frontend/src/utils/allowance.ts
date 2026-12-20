export type Plan = { next: string; bills: number; savings: number }

export function localDay(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
}

export function calculatePlan(balance: number, plan: Plan, today: string) {
  // Treat calendar dates as UTC midnights to avoid daylight-saving offsets.
  const days = (Date.parse(plan.next) - Date.parse(today)) / 86400000
  if (!Number.isInteger(days) || days < 1 || ![plan.bills, plan.savings].every(n => Number.isFinite(n) && n >= 0)) return null
  const cents = Math.round(balance * 100) - Math.round(plan.bills * 100) - Math.round(plan.savings * 100)
  return {
    days,
    daily: Math.floor(Math.max(0, cents) / days) / 100,
    shortfall: Math.max(0, -cents) / 100,
  }
}
