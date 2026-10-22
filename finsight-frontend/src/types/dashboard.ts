export type TransactionType = 'INCOME' | 'EXPENSE'
export interface CategorySummary { id: number; name: string; type: TransactionType }
export interface RecentTransaction {
  id: number
  amount: number
  type: TransactionType
  date: string
  description: string | null
  category: CategorySummary
}
export interface BudgetOverview {
  id: number
  category: CategorySummary
  budgetAmount: number
  amountSpent: number
  remainingAmount: number
  percentageUsed: number
}
export interface CategorySpending { category: CategorySummary; amountSpent: number }
export interface DashboardResponse {
  month: string
  currentBalance: number
  monthlyIncome: number
  monthlyExpenses: number
  activeBudgetCount: number
  totalBudgetCount: number
  recentTransactions: RecentTransaction[]
  budgetOverview: BudgetOverview[]
  categorySpending: CategorySpending[]
}
