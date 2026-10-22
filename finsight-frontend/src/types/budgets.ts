import type { Category } from './transactions'

// The Budget API returns amount, not the dashboard's budgetAmount field.
export interface Budget {
  id: number
  amount: number
  month: number
  year: number
  category: Category
}

export interface BudgetRequest {
  amount: number
  month: number
  year: number
  category: { id: number }
}
