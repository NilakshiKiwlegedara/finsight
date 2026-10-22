import axios from 'axios'
export function errorMessage(error: unknown): string {
  if (!axios.isAxiosError<unknown>(error)) return 'Something went wrong. Please try again.'
  if (!error.response) return error.code === 'ECONNABORTED' ? 'The request timed out. Please try again.' : 'Unable to reach FinSight. Check your connection and try again.'
  const data = error.response.data
  if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string') {
    const details = 'errors' in data && typeof data.errors === 'object' && data.errors !== null
      ? Object.entries(data.errors).filter((entry): entry is [string, string] => typeof entry[1] === 'string').map(([field, message]) => (field === 'passwordWithinByteLimit' ? 'Password' : field) + ': ' + message) : []
    return [data.message, ...details].join('. ')
  }
  return error.response.status >= 500 ? 'FinSight is temporarily unavailable. Please try again later.' : 'Your request could not be completed. Please try again.'
}
