import type { CategorySummary, TransactionType } from './dashboard'

export interface Category extends CategorySummary {
  default: boolean
  archived: boolean
}
export interface CategoryRequest { name: string; type: TransactionType }
