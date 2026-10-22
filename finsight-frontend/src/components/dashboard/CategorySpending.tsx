import { Card, Empty } from 'antd'
import type { CategorySpending as CategorySpendingItem } from '../../types/dashboard'
import { formatCurrency } from '../../utils/format'
const colors = ['#4b9fff', '#ffb24f', '#ab7fe9', '#727bf3', '#fa6e89', '#65c8bd']
export default function CategorySpending({ spending }: { spending: CategorySpendingItem[] }) {
  const total = spending.reduce((sum, item) => sum + item.amountSpent, 0)
  return <Card title="Spending by Category" extra={<span className="period-label">This month</span>} className="dashboard-panel"><div className="category-chart">{total <= 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No expenses this reporting month." /> : <><div className="donut-wrap"><svg viewBox="0 0 180 180" role="img" aria-label={`Total category spending: ${formatCurrency(total)}`}><circle cx="90" cy="90" r="67" fill="none" stroke="#edf2f7" strokeWidth="24" />{spending.map((item, index) => {
    const share = item.amountSpent / total
    const start = spending.slice(0, index).reduce((sum, previous) => sum + previous.amountSpent, 0) / total * 100
    return <circle key={item.category.id} cx="90" cy="90" r="67" pathLength="100" fill="none" stroke={colors[index % colors.length]} strokeWidth="24" strokeDasharray={`${share * 100} ${100 - share * 100}`} strokeDashoffset={-start} transform="rotate(-90 90 90)"><title>{item.category.name}: {formatCurrency(item.amountSpent)} ({(share * 100).toFixed(1)}%)</title></circle>
  })}</svg><div className="donut-label"><strong>{formatCurrency(total)}</strong><span>Total spent</span></div></div><ul className="chart-legend">{spending.map((item, index) => <li key={item.category.id}><span className="legend-dot" style={{ background: colors[index % colors.length] }} /><span>{item.category.name}</span><strong>{(item.amountSpent / total * 100).toFixed(1)}%</strong></li>)}</ul></>}</div></Card>
}
