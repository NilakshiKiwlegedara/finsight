import { useEffect, useSyncExternalStore } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { getToken, setToken, subscribeAuth, tokenExpiry } from '../utils/token'
export default function ProtectedRoute() {
  const token = useSyncExternalStore(subscribeAuth, getToken, () => null)
  useEffect(() => {
    if (!token) return
    const timer = window.setTimeout(() => setToken(null), Math.max(0, tokenExpiry(token) - Date.now()))
    return () => window.clearTimeout(timer)
  }, [token])
  return token ? <Outlet /> : <Navigate to="/login" replace />
}
