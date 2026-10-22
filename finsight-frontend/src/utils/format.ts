const currency = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatCurrency(amount: number): string { return currency.format(amount) }
export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-LK', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'))
}
export function formatMonth(value: string): string {
  return new Intl.DateTimeFormat('en-LK', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value + '-01T00:00:00Z'))
}
export function progressPercent(value: number): number { return Math.min(100, Math.max(0, value)) }
