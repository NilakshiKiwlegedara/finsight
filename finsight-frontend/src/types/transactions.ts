import type { RecentTransaction, TransactionType } from './dashboard'
import type { Category } from './categories'
export type { Category } from './categories'
export type Transaction = Omit<RecentTransaction, 'category'> & { category: Category }
export interface TransactionRequest {
  amount: number
  type: TransactionType
  date: string
  description: string | null
  category: { id: number }
}
