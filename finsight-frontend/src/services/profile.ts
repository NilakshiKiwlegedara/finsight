import { api } from './api'
import type { Profile, ProfileRequest } from '../types/profile'

export async function getProfile(signal?: AbortSignal): Promise<Profile> {
  return (await api.get<Profile>('/api/profile', { signal })).data
}
export async function updateProfile(request: ProfileRequest): Promise<Profile> {
  return (await api.put<Profile>('/api/profile', request)).data
}
