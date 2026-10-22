import type { CategorySpending } from './dashboard'

// Mirrors AnalyticsResponse and MonthlyTrend from the backend DTOs.
export interface MonthlyTrend {
  month: string
  income: number
  expenses: number
  netAmount: number
}

export interface AnalyticsResponse {
  startMonth: string
  endMonth: string
  months: number
  monthlyTrends: MonthlyTrend[]
  categorySpending: CategorySpending[]
}
