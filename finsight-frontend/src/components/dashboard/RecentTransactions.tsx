import { Card, Empty, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import { Link } from 'react-router-dom'
import type { RecentTransaction } from '../../types/dashboard'
import { formatCurrency, formatDate } from '../../utils/format'
const columns: TableColumnsType<RecentTransaction> = [
  { title: 'Date', dataIndex: 'date', render: (date: string) => formatDate(date) },
  { title: 'Description', key: 'description', render: (_, item) => <span>{item.description?.trim() || '—'}</span> },
  { title: 'Category', key: 'category', render: (_, item) => item.category.name },
  { title: 'Type', dataIndex: 'type', render: (type: RecentTransaction['type']) => <Tag color={type === 'INCOME' ? 'green' : 'red'}>{type === 'INCOME' ? 'Income' : 'Expense'}</Tag> },
  { title: 'Amount', key: 'amount', align: 'right', render: (_, item) => <span className={item.type === 'INCOME' ? 'income amount' : 'expense amount'}>{item.type === 'INCOME' ? '+' : '−'} {formatCurrency(item.amount)}</span> },
]
export default function RecentTransactions({ transactions }: { transactions: RecentTransaction[] }) {
  return <Card title="Recent Transactions" extra={<Link to="/transactions">View all →</Link>} className="dashboard-panel transactions-panel">{transactions.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No transactions yet. Your activity will appear here." /> : <Table<RecentTransaction> columns={columns} dataSource={transactions} rowKey="id" pagination={false} scroll={{ x: 620 }} size="small" />}</Card>
}
