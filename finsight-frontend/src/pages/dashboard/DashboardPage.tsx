import AllowancePlanner from '../../components/dashboard/AllowancePlanner'
import { useEffect, useState } from 'react'
import { Alert, Button, Card } from 'antd'
import { BarChartOutlined, BulbOutlined, PlusOutlined, ReloadOutlined, TagOutlined, WalletOutlined, WarningOutlined } from '@ant-design/icons'
import { Link, useOutletContext } from 'react-router-dom'
import type { ProfileLayoutContext } from '../../types/profile'
import { getDashboard } from '../../services/dashboard'
import type { DashboardResponse } from '../../types/dashboard'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatMonth } from '../../utils/format'
import DashboardSummary from '../../components/dashboard/DashboardSummary'
import RecentTransactions from '../../components/dashboard/RecentTransactions'
import BudgetProgress from '../../components/dashboard/BudgetProgress'
import CategorySpending from '../../components/dashboard/CategorySpending'
import DashboardLoading from '../../components/dashboard/DashboardLoading'
import IncomeExpenses from '../../components/dashboard/IncomeExpenses'
import LastMonthSummary from '../../components/dashboard/LastMonthSummary'
type DashboardState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: DashboardResponse }
export default function DashboardPage() {
  const { profile } = useOutletContext<ProfileLayoutContext>()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [request, setRequest] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getDashboard(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ status: 'ready', data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [request])
  function reload() { setState({ status: 'loading' }); setRequest(value => value + 1) }
  let financialStatus: 'neutral' | 'positive' | 'warning' = 'neutral'
  let financialMessage = state.status === 'loading' ? 'Checking your month…' : 'Refresh to see your monthly status.'
  if (state.status === 'ready') {
    const { monthlyIncome, monthlyExpenses } = state.data
    const remaining = Math.round((monthlyIncome - monthlyExpenses) * 100) / 100
    financialStatus = remaining < 0 ? 'warning' : remaining > 0 ? 'positive' : 'neutral'
    financialMessage = monthlyIncome === 0 && monthlyExpenses === 0
      ? 'No activity this month yet. Add your first transaction.'
      : remaining > 0 ? `You have ${formatCurrency(remaining)} left this month. Keep an eye on spending.`
        : remaining < 0 ? 'Spending exceeds income this month. Review your expenses.'
          : 'Income and expenses are balanced this month.'
  }
  return <><div className="dashboard-heading"><div><span className="welcome-label">Welcome back,</span><h1 className="dashboard-greeting">{profile?.name.trim().split(/\s+/)[0] || 'Your financial overview'} <span className="welcome-wave" role="img" aria-label="Waving hand">👋</span></h1><p className="muted">{state.status === 'ready' ? `${formatMonth(state.data.month)} · Here's how your finances are doing.` : 'A little clarity for a brighter financial future.'}</p></div><div className="dashboard-heading-actions"><span className={`dashboard-quote financial-status-${financialStatus}`} aria-live="polite">{financialStatus === 'warning' && <WarningOutlined aria-hidden="true" />} {financialMessage}</span><Button icon={<ReloadOutlined />} onClick={reload} disabled={state.status === 'loading'} aria-label="Refresh dashboard">Refresh</Button></div></div>
    {state.status === 'loading' && <DashboardLoading />}
    {state.status === 'error' && <Alert type="error" showIcon title="Unable to load your dashboard" description={state.message} role="alert" action={<Button onClick={reload}>Try again</Button>} />}
    {state.status === 'ready' && <><DashboardSummary data={state.data} />{profile?.email && <AllowancePlanner key={profile.email} allTime={state.data.currentBalance} monthly={state.data.monthlyIncome - state.data.monthlyExpenses} />}<div className="dashboard-charts"><IncomeExpenses refresh={request} /><CategorySpending spending={state.data.categorySpending} /><BudgetProgress budgets={state.data.budgetOverview} /></div><div className="dashboard-bottom"><RecentTransactions transactions={state.data.recentTransactions} /><div className="dashboard-actions-column"><Card title="Quick Actions" className="dashboard-panel"><div className="quick-actions"><Link to="/transactions" className="quick-action action-green"><PlusOutlined /><span>Transactions</span></Link><Link to="/budgets" className="quick-action action-purple"><WalletOutlined /><span>Budgets</span></Link><Link to="/analytics" className="quick-action action-blue"><BarChartOutlined /><span>View analytics</span></Link></div></Card><LastMonthSummary key={request} refresh={request} /><div className="financial-tip"><BulbOutlined aria-hidden="true" /><div><strong>Financial tip</strong><p>Review your spending regularly. Small habits today can help you reach your goals tomorrow.</p></div></div><div className="reporting-note"><TagOutlined aria-hidden="true" /> Budget and category totals reflect the reporting month.</div></div></div></>}
  </>
}
