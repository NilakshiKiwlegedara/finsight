import { api } from './api'
import type { Category, CategoryRequest } from '../types/categories'

export async function getAllCategories(signal?: AbortSignal): Promise<Category[]> {
  return (await api.get<Category[]>('/api/categories', { params: { includeArchived: true }, signal })).data
}
export async function saveCategory(body: CategoryRequest, id?: number): Promise<Category> {
  return (id === undefined ? await api.post<Category>('/api/categories', body)
    : await api.put<Category>(`/api/categories/${id}`, body)).data
}
export async function archiveCategory(id: number): Promise<Category> {
  return (await api.patch<Category>(`/api/categories/${id}/archive`)).data
}
