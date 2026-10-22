import { api } from './api'
import type { AnalyticsResponse } from '../types/analytics'

export async function getAnalytics(months: number, signal?: AbortSignal): Promise<AnalyticsResponse> {
  return (await api.get<AnalyticsResponse>('/api/analytics', { params: { months }, signal })).data
}
