import { api } from './api'
import type { Budget, BudgetRequest } from '../types/budgets'

export async function getBudgets(signal?: AbortSignal): Promise<Budget[]> {
  return (await api.get<Budget[]>('/api/budgets', { signal })).data
}

export async function saveBudget(body: BudgetRequest, id?: number): Promise<Budget> {
  const response = id === undefined
    ? await api.post<Budget>('/api/budgets', body)
    : await api.put<Budget>(`/api/budgets/${id}`, body)
  return response.data
}

export async function deleteBudget(id: number): Promise<void> {
  await api.delete(`/api/budgets/${id}`)
}
