import { Card, Skeleton } from 'antd'
export default function DashboardLoading() {
  return <div role="status" aria-label="Loading dashboard" aria-busy="true"><div className="dashboard-summary">{[1, 2, 3, 4].map(key => <Card key={key}><Skeleton active title paragraph={{ rows: 2 }} /></Card>)}</div><Card><Skeleton active paragraph={{ rows: 5 }} /></Card></div>
}
