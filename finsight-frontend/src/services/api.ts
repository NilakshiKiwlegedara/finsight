import axios from 'axios'
import { getToken, setToken } from '../utils/token'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/', timeout: 15000, headers: { 'Content-Type': 'application/json' } })
api.interceptors.request.use(config => {
  const token = getToken()
  if (token && !config.url?.startsWith('/api/auth/')) config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(response => response, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.startsWith('/api/auth/')) setToken(null)
  return Promise.reject(error)
})
