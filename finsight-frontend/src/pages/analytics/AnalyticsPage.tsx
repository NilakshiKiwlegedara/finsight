import { lazy, Suspense, useEffect, useState } from 'react'
import { Alert, Button, Card, Empty, Select, Skeleton, Space } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, ReloadOutlined, SwapOutlined, WalletOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { getAnalytics } from '../../services/analytics'
import type { AnalyticsResponse } from '../../types/analytics'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatMonth } from '../../utils/format'
import './analytics.css'

// Load the chart library only when this page has a report to display.
const AnalyticsCharts = lazy(() => import('../../components/analytics/AnalyticsCharts'))

type AnalyticsState = { status: 'loading' } | { status: 'error'; message: string }
  | { status: 'ready'; data: AnalyticsResponse }

function AnalyticsReport({ months, onRetry }: { months: number; onRetry: () => void }) {
  const [state, setState] = useState<AnalyticsState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    getAnalytics(months, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ status: 'ready', data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [months])

  if (state.status === 'loading') return <div role="status" aria-label="Loading analytics" aria-busy="true">
    <div className="analytics-summary">{[1, 2, 3, 4].map(key => <Card key={key}><Skeleton active paragraph={{ rows: 2 }} /></Card>)}</div>
    <div className="analytics-chart-grid">{[1, 2].map(key => <Card key={key} className="analytics-panel"><Skeleton active paragraph={{ rows: 6 }} /></Card>)}</div>
  </div>
  if (state.status === 'error') return <Alert type="error" showIcon role="alert" title="Unable to load analytics"
    description={state.message} action={<Button onClick={onRetry}>Try again</Button>} />

  const data = {
    ...state.data,
    monthlyTrends: state.data.monthlyTrends.map(item => ({
      ...item,
      netAmount: (Math.round(item.income * 100) - Math.round(item.expenses * 100)) / 100,
    })),
  }
  // Sum integer cents to preserve two-decimal monetary totals.
  const totalIncome = data.monthlyTrends.reduce((sum, item) => sum + Math.round(item.income * 100), 0) / 100
  const totalExpenses = data.monthlyTrends.reduce((sum, item) => sum + Math.round(item.expenses * 100), 0) / 100
  const totalNet = (Math.round(totalIncome * 100) - Math.round(totalExpenses * 100)) / 100
  const averageMonthlySpending = totalExpenses / data.months
  const hasActivity = data.monthlyTrends.some(item => item.income !== 0 || item.expenses !== 0)
    || data.categorySpending.some(item => item.amountSpent > 0)
  const metrics = [
    { title: 'Total Income', value: totalIncome, icon: <ArrowUpOutlined />, color: 'green', note: 'Money earned during this period' },
    { title: 'Total Expenses', value: totalExpenses, icon: <ArrowDownOutlined />, color: 'red', note: 'Money spent during this period' },
    { title: 'Net Cash Flow', value: totalNet, icon: <SwapOutlined />, color: 'purple', note: 'Income minus expenses' },
    { title: 'Average Monthly Spending', value: averageMonthlySpending, icon: <WalletOutlined />, color: 'red', note: 'Average amount spent per month' },
  ]

  return <>
    <p className="analytics-period-caption" role="status">{formatMonth(data.startMonth)} – {formatMonth(data.endMonth)} · {data.months} months</p>
    <section className="analytics-summary" aria-label="Analytics summary">
      {metrics.map(metric => <Card key={metric.title} className={`analytics-metric analytics-metric-${metric.color}`}>
        <span className="analytics-metric-icon" aria-hidden="true">{metric.icon}</span>
        <div><span className="analytics-metric-title">{metric.title}</span>
          <strong className={metric.value < 0 ? 'analytics-negative' : ''}>{formatCurrency(metric.value)}</strong>
          <small>{metric.note}</small>
        </div>
      </Card>)}
    </section>
    {hasActivity ? <Suspense fallback={<Card className="analytics-panel"><div role="status" aria-label="Loading charts"><Skeleton active paragraph={{ rows: 5 }} /></div></Card>}>
      <AnalyticsCharts data={data} />
    </Suspense> : <Card className="analytics-panel analytics-empty">
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No income or expenses in this period.">
        <Link to="/transactions">Go to Transactions to record your activity →</Link>
      </Empty>
    </Card>}
    <Card className="analytics-panel analytics-data-panel">
      <details><summary>Monthly Financial Breakdown</summary>
        <div className="analytics-table-scroll">
          <table><caption>Monthly totals in LKR for the selected reporting period</caption>
            <thead><tr><th scope="col">Month</th><th scope="col">Income</th><th scope="col">Expenses</th><th scope="col">Net cash flow</th></tr></thead>
            <tbody>{data.monthlyTrends.map(item => <tr key={item.month}>
              <th scope="row">{formatMonth(item.month)}</th><td>{formatCurrency(item.income)}</td>
              <td>{formatCurrency(item.expenses)}</td><td className={item.netAmount < 0 ? 'analytics-negative' : ''}>{formatCurrency(item.netAmount)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </Card>
    <p className="analytics-report-note">Reports include the current reporting month and preceding months. Months without activity are shown as zero. Category spending covers the whole selected period.</p>
  </>
}

export default function AnalyticsPage() {
  const [months, setMonths] = useState(6)
  const [refresh, setRefresh] = useState(0)
  function reload() { setRefresh(value => value + 1) }

  return <div className="analytics-page">
    <div className="analytics-heading"><div><h1>Analytics</h1><p>Understand your spending habits.</p></div>
      <Space><Button icon={<ReloadOutlined />} aria-label="Refresh analytics" onClick={reload} />
        <Select aria-label="Analytics period" value={months} onChange={setMonths} options={[
          { value: 3, label: 'Last 3 months' }, { value: 6, label: 'Last 6 months' }, { value: 12, label: 'Last 12 months' },
        ]} />
      </Space>
    </div>
    {/* Remounting clears the previous report immediately and cancels its pending request. */}
    <AnalyticsReport key={`${months}-${refresh}`} months={months} onRetry={reload} />
  </div>
}
