import { Card, Empty, Progress } from 'antd'
import { Link } from 'react-router-dom'
import { WalletOutlined } from '@ant-design/icons'
import type { BudgetOverview } from '../../types/dashboard'
import { formatCurrency, progressPercent } from '../../utils/format'
const colors = ['#139b68', '#3599f5', '#9561ec', '#f5a34a']
export default function BudgetProgress({ budgets }: { budgets: BudgetOverview[] }) {
  return <Card title="Budget Overview" extra={<span className="period-label">This month</span>} className="dashboard-panel"><div className="budget-list">{budgets.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No budgets for this reporting month." /> : budgets.map((budget, index) => {
    const over = budget.remainingAmount < 0
    const color = colors[index % colors.length]
    return <div className="budget-item" key={budget.id}><span className="category-icon" style={{ color, background: `${color}15` }} aria-hidden="true"><WalletOutlined /></span><div className="budget-item-main"><div className="budget-title"><strong>{budget.category.name}</strong><span>{formatCurrency(budget.amountSpent)} / {formatCurrency(budget.budgetAmount)}</span></div><Progress percent={progressPercent(budget.percentageUsed)} strokeColor={over ? '#ec5965' : color} showInfo={false} size="small" /><div className={`budget-caption ${over ? 'budget-over' : ''}`}><span>{formatCurrency(Math.abs(budget.remainingAmount))} {over ? 'over budget' : 'remaining'}</span><strong>{budget.percentageUsed.toFixed(1)}%</strong></div></div></div>
  })}</div><Link className="panel-footer-link" to="/budgets">View all budgets →</Link></Card>
}
