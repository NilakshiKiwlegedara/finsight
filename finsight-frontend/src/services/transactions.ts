import { api } from './api'
import type { Category, Transaction, TransactionRequest } from '../types/transactions'
import type { TransactionType } from '../types/dashboard'
export async function createCategory(name: string, type: TransactionType): Promise<Category> {
  return (await api.post<Category>('/api/categories', { name, type })).data
}
export async function getTransactions(signal?: AbortSignal): Promise<Transaction[]> {
  return (await api.get<Transaction[]>('/api/transactions', { signal })).data
}
export async function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return (await api.get<Category[]>('/api/categories', { signal })).data
}
export async function saveTransaction(body: TransactionRequest, id?: number): Promise<Transaction> {
  return (id === undefined ? await api.post<Transaction>('/api/transactions', body) : await api.put<Transaction>(`/api/transactions/${id}`, body)).data
}
export async function deleteTransaction(id: number): Promise<void> {
  await api.delete(`/api/transactions/${id}`)
}
