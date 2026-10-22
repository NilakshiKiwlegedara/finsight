import { api } from './api'
import type { DashboardResponse } from '../types/dashboard'
export async function getDashboard(signal?: AbortSignal): Promise<DashboardResponse> {
  return (await api.get<DashboardResponse>('/api/dashboard', { signal })).data
}
