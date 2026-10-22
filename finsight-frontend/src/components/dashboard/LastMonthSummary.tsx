import { useEffect, useState } from 'react'
import { Alert, Button, Card, Skeleton } from 'antd'
import { getAnalytics } from '../../services/analytics'
import type { MonthlyTrend } from '../../types/analytics'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatMonth } from '../../utils/format'

type State = { status: 'loading' } | { status: 'error'; message: string }
  | { status: 'ready'; month: string; totals: MonthlyTrend | undefined }

export default function LastMonthSummary({ refresh }: { refresh: number }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getAnalytics(2, controller.signal).then(data => {
      if (controller.signal.aborted) return
      // Use the backend reporting month, including the January-to-December rollover.
      const [year, month] = data.endMonth.split('-').map(Number)
      const previous = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`
      setState({ status: 'ready', month: previous, totals: data.monthlyTrends.find(item => item.month === previous) })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [refresh, attempt])
  let content
  if (state.status === 'loading') content = <Skeleton active paragraph={{ rows: 2 }} title={false} />
  else if (state.status === 'error') content = <Alert type="error" showIcon title="Last month unavailable" description={state.message} action={<Button size="small" onClick={() => { setState({ status: 'loading' }); setAttempt(value => value + 1) }}>Retry</Button>} />
  else {
    const { totals } = state
    const noData = !totals || (totals.income === 0 && totals.expenses === 0)
    const net = totals ? Math.round((totals.income - totals.expenses) * 100) / 100 : 0
    const message = noData ? 'No transactions last month.'
      : net > 0 ? `You saved ${formatCurrency(net)} last month.`
        : net < 0 ? `You spent ${formatCurrency(-net)} more than your income last month.`
          : 'Your income and expenses were balanced last month.'
    content = <><p className="panel-note">{formatMonth(state.month)}</p><p>{message}</p>{!noData && <div className="last-month-totals"><span>Income <strong>{formatCurrency(totals!.income)}</strong></span><span>Expenses <strong>{formatCurrency(totals!.expenses)}</strong></span></div>}</>
  }
  return <Card title="Last Month" className="dashboard-panel last-month-summary">{content}</Card>
}
