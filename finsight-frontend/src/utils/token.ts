const KEY = 'finsight.token'
const EVENT = 'finsight:auth-change'
export function tokenExpiry(token: string): number {
  try {
    const payload: unknown = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (typeof payload === 'object' && payload !== null && 'exp' in payload && typeof payload.exp === 'number') return payload.exp * 1000
  } catch { /* Invalid tokens are treated as signed out. */ }
  return 0
}
export function getToken(): string | null {
  const token = sessionStorage.getItem(KEY)
  return token && tokenExpiry(token) > Date.now() ? token : null
}
export function setToken(token: string | null) {
  if (token) sessionStorage.setItem(KEY, token)
  else sessionStorage.removeItem(KEY)
  window.dispatchEvent(new Event(EVENT))
}
export function subscribeAuth(callback: () => void) {
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', callback)
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener('storage', callback) }
}
