import { Card } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, PieChartOutlined, WalletOutlined } from '@ant-design/icons'
import type { DashboardResponse } from '../../types/dashboard'
import { formatCurrency } from '../../utils/format'
export default function DashboardSummary({ data }: { data: DashboardResponse }) {
  const remaining = Math.round((data.monthlyIncome - data.monthlyExpenses) * 100) / 100
  const remainingNote = remaining > 0 ? 'Income left after expenses this month'
    : remaining < 0 ? 'Expenses exceed income this month' : 'No income remaining this month'
  const metrics = [
    { label: 'Remaining This Month', value: formatCurrency(remaining), note: remainingNote, icon: <WalletOutlined />, color: 'green' },
    { label: 'Monthly Income', value: formatCurrency(data.monthlyIncome), note: 'Received this reporting month', icon: <ArrowUpOutlined />, color: 'blue' },
    { label: 'Monthly Expenses', value: formatCurrency(data.monthlyExpenses), note: 'Spent this reporting month', icon: <ArrowDownOutlined />, color: 'red' },
    { label: 'Active Budgets', value: String(data.activeBudgetCount), note: 'Budgets for this reporting month', icon: <PieChartOutlined />, color: 'purple' },
  ]
  return <section className="dashboard-summary" aria-label="Financial summary">{metrics.map(metric => <Card key={metric.label} className={`metric-card metric-${metric.color}`}><span className="metric-icon" aria-hidden="true">{metric.icon}</span><div><span className="metric-label">{metric.label}</span><strong className="metric-value">{metric.value}</strong><span className="metric-note">{metric.note}</span></div></Card>)}</section>
}
