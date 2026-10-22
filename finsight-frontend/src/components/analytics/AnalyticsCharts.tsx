import { Card, Empty } from 'antd'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { AnalyticsResponse } from '../../types/analytics'
import { formatCurrency, formatMonth } from '../../utils/format'

const incomeColor = '#169b69'
const expenseColor = '#ff6d79'
const categoryColors = ['#4b9fff', '#ffb24f', '#ab7fe9', '#727bf3', '#fa6e89', '#65c8bd']
const compactNumber = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
function monthLabel(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    .format(new Date(`${value}-01T00:00:00Z`))
}
const axisStyle = { fill: '#526b86', fontSize: 12 }
const tooltipStyle = { borderRadius: 8, borderColor: '#e8eff5', fontSize: 13, color: '#203a30', padding: '10px 12px', lineHeight: 1.5 }

export default function AnalyticsCharts({ data }: { data: AnalyticsResponse }) {
  const totalCategorySpending = data.categorySpending.reduce((sum, item) => sum + Math.round(item.amountSpent * 100), 0) / 100
  const categoryData = data.categorySpending.map((item, index) => ({
    id: item.category.id, name: item.category.name, amount: item.amountSpent,
    share: totalCategorySpending > 0 ? item.amountSpent / totalCategorySpending * 100 : 0,
    color: categoryColors[index % categoryColors.length],
  }))

  return <>
    <div className="analytics-chart-grid">
      <Card title="Income vs Expenses" className="analytics-panel">
        <p className="analytics-chart-note">Monthly totals · LKR</p>
        <div className="analytics-chart" aria-label="Monthly income and expense comparison">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={data.monthlyTrends} margin={{ top: 12, right: 12, left: 0, bottom: 0 }} barGap={3} accessibilityLayer>
              <CartesianGrid stroke="#edf1f6" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={axisStyle} tickLine={false} axisLine={{ stroke: '#dfe8f1' }} minTickGap={24} />
              <YAxis tickFormatter={value => compactNumber.format(value)} tick={axisStyle} tickLine={false} axisLine={false} width={54} />
              <Tooltip formatter={value => formatCurrency(Number(value))} labelFormatter={label => formatMonth(String(label))} contentStyle={tooltipStyle} />
              <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 13, paddingTop: 14 }} />
              <Bar dataKey="income" name="Income" fill={incomeColor} radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
              <Bar dataKey="expenses" name="Expenses" fill={expenseColor} radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Spending by Category" className="analytics-panel">
        <p className="analytics-chart-note">Expenses across the selected period</p>
        {totalCategorySpending <= 0 ? <div className="analytics-category-empty"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No expenses in this period." /></div>
          : <div className="analytics-category-content">
            <div className="analytics-donut" aria-label="Category spending chart">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart accessibilityLayer>
                  <Pie data={categoryData} dataKey="amount" nameKey="name" innerRadius="64%" outerRadius="88%" paddingAngle={0} stroke="none" isAnimationActive={false}>
                    {categoryData.map(item => <Cell key={item.id} fill={item.color} />)}
                  </Pie>
                  <Tooltip formatter={value => formatCurrency(Number(value))} contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="analytics-donut-label"><strong>{formatCurrency(totalCategorySpending)}</strong><span>Total spent</span></div>
            </div>
            <ul className="analytics-category-legend" aria-label="Category spending breakdown">
              {categoryData.map(item => <li key={item.id}>
                <i style={{ background: item.color }} aria-hidden="true" /><span>{item.name}</span>
                <strong>{item.share.toFixed(1)}%</strong><small>{formatCurrency(item.amount)}</small>
              </li>)}
            </ul>
          </div>}
      </Card>
    </div>

  </>
}
