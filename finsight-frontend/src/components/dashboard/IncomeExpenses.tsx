import { useEffect, useState } from 'react'
import { Alert, Button, Card, Empty, Select, Skeleton } from 'antd'
import { api } from '../../services/api'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatMonth } from '../../utils/format'
interface Trend { month: string; income: number; expenses: number; netAmount: number }
interface Analytics { monthlyTrends: Trend[] }
type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: Analytics }
function TrendChart({ months }: { months: number }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.get<Analytics>('/api/analytics', { params: { months }, signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) setState({ status: 'ready', data: response.data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [months, attempt])
  if (state.status === 'loading') return <div role="status" aria-label="Loading income and expense chart"><Skeleton active paragraph={{ rows: 5 }} /></div>
  if (state.status === 'error') return <Alert type="error" showIcon title="Chart unavailable" description={state.message} action={<Button size="small" onClick={() => { setState({ status: 'loading' }); setAttempt(value => value + 1) }}>Retry</Button>} />
  const trends = state.data.monthlyTrends
  if (!trends.length || trends.every(item => item.income === 0 && item.expenses === 0)) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Your income and expenses will appear here." />
  const max = Math.max(...trends.flatMap(item => [item.income, item.expenses]), 1)
  const step = 280 / trends.length
  return <><svg className="income-chart" viewBox="0 0 350 235" role="img" aria-label={`Income and expenses over ${months} months in LKR`}><title>Monthly income and expenses in LKR</title>{[0, 1, 2, 3, 4].map(index => <g key={index}><line x1="52" x2="336" y1={185 - index * 40} y2={185 - index * 40} stroke="#edf1f6" /><text x="45" y={189 - index * 40} textAnchor="end" className="chart-axis">{new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(max * index / 4)}</text></g>)}{trends.map((item, index) => {
    const x = 56 + index * step
    const width = Math.min(13, step * .28)
    return <g key={item.month}><rect x={x + step * .15} y={185 - item.income / max * 160} width={width} height={item.income / max * 160} rx="2" fill="#22a777"><title>{formatMonth(item.month)} income: {formatCurrency(item.income)}</title></rect><rect x={x + step * .15 + width + 3} y={185 - item.expenses / max * 160} width={width} height={item.expenses / max * 160} rx="2" fill="#ff7078"><title>{formatMonth(item.month)} expenses: {formatCurrency(item.expenses)}</title></rect><text x={x + step * .5} y="207" textAnchor="middle" className="chart-axis">{formatMonth(item.month).split(' ')[0].slice(0, 3)}</text></g>
  })}</svg><div className="trend-legend"><span><i style={{ background: '#22a777' }} />Income</span><span><i style={{ background: '#ff7078' }} />Expenses</span></div><details className="chart-data"><summary>View chart data</summary><table><caption>Monthly totals in LKR</caption><thead><tr><th>Month</th><th>Income</th><th>Expenses</th></tr></thead><tbody>{trends.map(item => <tr key={item.month}><th>{formatMonth(item.month)}</th><td>{formatCurrency(item.income)}</td><td>{formatCurrency(item.expenses)}</td></tr>)}</tbody></table></details></>
}
export default function IncomeExpenses({ refresh }: { refresh: number }) {
  const [months, setMonths] = useState(6)
  return <Card title="Income vs Expenses" className="dashboard-panel" extra={<Select aria-label="Income and expense period" value={months} onChange={setMonths} size="small" options={[{ value: 3, label: 'Last 3 months' }, { value: 6, label: 'Last 6 months' }, { value: 12, label: 'Last 12 months' }]} />}><TrendChart key={`${months}-${refresh}`} months={months} /></Card>
}
