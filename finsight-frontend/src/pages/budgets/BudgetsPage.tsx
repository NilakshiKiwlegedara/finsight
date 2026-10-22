import { useEffect, useRef, useState } from 'react'
import { Alert, App, Button, Card, Empty, Modal, Progress, Select, Skeleton, Space, Tabs, Tooltip } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, WalletOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import BudgetForm from '../../components/budgets/BudgetForm'
import { deleteBudget, getBudgets } from '../../services/budgets'
import { getCategories, getTransactions } from '../../services/transactions'
import type { Budget } from '../../types/budgets'
import type { Category, Transaction } from '../../types/transactions'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatMonth, progressPercent } from '../../utils/format'
import './budgets.css'

type BudgetState = { status: 'loading' } | { status: 'error'; message: string }
  | { status: 'ready'; budgets: Budget[]; categories: Category[] }
type SpendingState = { status: 'loading' } | { status: 'error'; message: string }
  | { status: 'ready'; transactions: Transaction[] }
const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, index, 1))),
}))
const yearOptions = Array.from({ length: 201 }, (_, index) => ({ value: 1900 + index, label: String(1900 + index) }))
const colors = ['#139b68', '#3599f5', '#9561ec', '#f5a34a']
function budgetFeedback(spent: number, limit: number, monthly = false) {
  const spentCents = Math.round(spent * 100)
  const limitCents = Math.round(limit * 100)
  const label = monthly ? 'Monthly budget' : 'Budget'
  if (spentCents > limitCents) return { type: 'error' as const, message: `${label} exceeded by ${formatCurrency((spentCents - limitCents) / 100)}.` }
  if (limitCents <= 0) return null
  if (spentCents === limitCents) return { type: 'warning' as const, message: `${label} limit reached.` }
  if (spentCents * 100 >= limitCents * 80) return { type: 'warning' as const, message: monthly ? 'Approaching monthly budget limit.' : 'Approaching budget limit.' }
  return null
}

export default function BudgetsPage() {
  const { message } = App.useApp()
  const [state, setState] = useState<BudgetState>({ status: 'loading' })
  const [spending, setSpending] = useState<SpendingState>({ status: 'loading' })
  const [request, setRequest] = useState(0)
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [tab, setTab] = useState('monthly')
  const [editor, setEditor] = useState<{ budget?: Budget } | null>(null)
  const [remove, setRemove] = useState<Budget | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const mounted = useRef(false)
  const deleting = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getBudgets(controller.signal), getCategories(controller.signal)])
      .then(([budgets, categories]) => {
        if (!controller.signal.aborted) setState({ status: 'ready', budgets, categories })
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
      })
    // Spending is optional: failure must not block creating or managing budget limits.
    getTransactions(controller.signal).then(transactions => {
      if (!controller.signal.aborted) setSpending({ status: 'ready', transactions })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSpending({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [request])

  function refresh() {
    setState({ status: 'loading' })
    setSpending({ status: 'loading' })
    setRequest(value => value + 1)
  }

  function saved(budget: Budget) {
    if (!mounted.current) return
    setState(current => current.status === 'ready' ? {
      ...current, budgets: [...current.budgets.filter(item => item.id !== budget.id), budget],
    } : current)
    setMonth(budget.month)
    setYear(budget.year)
    setEditor(null)
    void message.success(editor?.budget ? 'Budget updated.' : 'Budget added.')
  }

  async function confirmDelete() {
    if (!remove || deleting.current) return
    const id = remove.id
    deleting.current = true
    setDeletePending(true)
    setDeleteError(null)
    try {
      await deleteBudget(id)
      if (!mounted.current) return
      setState(current => current.status === 'ready'
        ? { ...current, budgets: current.budgets.filter(item => item.id !== id) } : current)
      setRemove(null)
      void message.success('Budget deleted.')
    } catch (error: unknown) {
      if (mounted.current) setDeleteError(errorMessage(error))
    } finally {
      deleting.current = false
      if (mounted.current) setDeletePending(false)
    }
  }

  const period = `${year}-${String(month).padStart(2, '0')}`
  const periodLabel = formatMonth(period)
  const budgets = state.status === 'ready'
    ? state.budgets.filter(budget => budget.month === month && budget.year === year).sort((a, b) => a.id - b.id) : []
  const categories = state.status === 'ready' ? state.categories : []
  // Sum integer cents to avoid floating-point rounding in displayed financial totals.
  const spentByCategory = new Map<number, number>()
  if (spending.status === 'ready') {
    for (const transaction of spending.transactions) {
      if (transaction.type === 'EXPENSE' && transaction.date.slice(0, 7) === period) {
        const id = transaction.category.id
        spentByCategory.set(id, (spentByCategory.get(id) ?? 0) + Math.round(transaction.amount * 100))
      }
    }
  }
  const budgetedCategories = new Set(budgets.map(budget => budget.category.id))
  const totalLimit = budgets.reduce((sum, budget) => sum + Math.round(budget.amount * 100), 0) / 100
  // Duplicate category budgets share spending, so count each category only once here.
  const totalSpent = [...budgetedCategories].reduce((sum, id) => sum + (spentByCategory.get(id) ?? 0), 0) / 100
  const remaining = totalLimit - totalSpent
  const percent = totalLimit > 0 ? totalSpent / totalLimit * 100 : null
  const spendingReady = spending.status === 'ready'
  const monthlyFeedback = spendingReady ? budgetFeedback(totalSpent, totalLimit, true) : null

  const categoryPanel = <Card title="Category Budgets" extra={<span className="budgets-period-label">{periodLabel}</span>} className="budgets-panel">
    {budgets.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No budgets for this month. Add a budget to get started." />
      : <ul className="budgets-category-list">{budgets.map((budget, index) => {
        const spent = (spentByCategory.get(budget.category.id) ?? 0) / 100
        const used = budget.amount > 0 ? spent / budget.amount * 100 : null
        const over = spent > budget.amount
        const feedback = budgetFeedback(spent, budget.amount)
        const color = colors[index % colors.length]
        return <li key={budget.id}>
          <span className="budgets-category-icon" style={{ color, background: `${color}15` }} aria-hidden="true"><WalletOutlined /></span>
          <div className="budgets-category-body">
            <div className="budgets-category-title"><strong>{budget.category.name}</strong>
              <span>{spendingReady ? `${formatCurrency(spent)} / ` : 'Limit: '}{formatCurrency(budget.amount)}</span>
            </div>
            {spendingReady ? <>
              <Progress percent={progressPercent(used ?? 0)} showInfo={false} strokeColor={feedback?.type === 'error' ? '#ec5965' : feedback ? '#d89614' : color} size="small" />
              <div className={`budgets-category-caption ${feedback?.type === 'error' ? 'budgets-over' : feedback ? 'budgets-warning' : ''}`}>
                <span>{formatCurrency(Math.abs(budget.amount - spent))} {over ? 'over budget' : 'remaining'}</span>
                <strong>{used === null ? 'No positive limit' : `${used.toFixed(1)}%`}</strong>
              </div>
              {feedback && <Alert className="budgets-feedback" type={feedback.type} showIcon title={feedback.message} />}
            </> : <p className="budgets-limited">{spending.status === 'loading' ? 'Loading spending…' : 'Spending unavailable'}</p>}
          </div>
          <Space size={0} className="budgets-row-actions">
            <Tooltip title="Edit budget"><Button type="text" icon={<EditOutlined />} aria-label={`Edit budget ${budget.id}`} onClick={() => setEditor({ budget })} /></Tooltip>
            <Tooltip title="Delete budget"><Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete budget ${budget.id}`} onClick={() => { setDeleteError(null); setRemove(budget) }} /></Tooltip>
          </Space>
        </li>
      })}</ul>}
    {tab === 'monthly' && budgets.length > 0 && <Button type="link" block className="budgets-manage-link" onClick={() => setTab('categories')}>Manage Category Budgets →</Button>}
  </Card>

  return <div className="budgets-page">
    <div className="budgets-heading"><div><h1>Budgets</h1><p>Set spending limits and stay on track.</p></div>
      <Space><Tooltip title="Refresh budgets"><Button icon={<ReloadOutlined />} aria-label="Refresh budgets" disabled={state.status === 'loading'} onClick={refresh} /></Tooltip>
        <Button type="primary" icon={<PlusOutlined />} aria-label="Add Budget" disabled={state.status !== 'ready'} onClick={() => setEditor({})}>Add Budget</Button>
      </Space>
    </div>
    <div className="budgets-navigation">
      <Tabs activeKey={tab} onChange={setTab} items={[{ key: 'monthly', label: 'Monthly Budget' }, { key: 'categories', label: 'Category Budgets' }]} />
      <div className="budgets-period-controls">
        <Select aria-label="Budget month" value={month} options={monthOptions} onChange={setMonth} />
        <Select aria-label="Budget year" showSearch optionFilterProp="label" value={year} options={yearOptions} onChange={setYear} />
      </div>
    </div>
    {state.status === 'loading' && <div className="budgets-grid" role="status" aria-label="Loading budgets" aria-busy="true">
      <Card className="budgets-panel"><Skeleton active paragraph={{ rows: 5 }} /></Card>
      <Card className="budgets-panel"><Skeleton active paragraph={{ rows: 5 }} /></Card>
    </div>}
    {state.status === 'error' && <Alert type="error" showIcon role="alert" title="Unable to load budgets" description={state.message} action={<Button onClick={refresh}>Try again</Button>} />}
    {state.status === 'ready' && <>
      {!categories.length && <Alert className="budgets-alert" type="info" showIcon title="No categories yet" description={<>Create a category on the <Link to="/transactions">Transactions page</Link>, then refresh Budgets.</>} />}
      {spending.status === 'error' && <Alert className="budgets-alert" type="warning" showIcon role="alert" title="Spending unavailable" description={spending.message} action={<Button onClick={refresh}>Retry</Button>} />}
      <div className={`budgets-grid ${tab === 'categories' ? 'budgets-grid-categories' : ''}`}>
        {tab === 'monthly' && <Card title="Monthly Budget" extra={<span className="budgets-period-label">{periodLabel}</span>} className="budgets-panel">
          {budgets.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No monthly budget limits set yet." /> : <>
            <div className="budgets-monthly-summary">
              {spendingReady && percent !== null ? <Progress type="circle" size={190} strokeWidth={9} percent={progressPercent(percent)} strokeColor={monthlyFeedback?.type === 'error' ? '#ec5965' : monthlyFeedback ? '#d89614' : '#109561'} trailColor="#e8eef3"
                format={() => <div className={`budgets-circle-label ${monthlyFeedback?.type === 'error' ? 'budgets-over' : monthlyFeedback ? 'budgets-warning' : ''}`}><strong>{formatCurrency(totalSpent)}</strong><span>of {formatCurrency(totalLimit)}</span><small>{percent.toFixed(1)}% used</small></div>} />
                : <div className="budgets-limit-summary"><span>Total budget limits</span><strong>{formatCurrency(totalLimit)}</strong><small>{spendingReady ? 'No positive limit' : spending.status === 'loading' ? 'Loading spending…' : 'Spending unavailable'}</small></div>}
              <div className="budgets-monthly-facts">
                <span>{spendingReady ? remaining < 0 ? 'Over budget' : 'Remaining' : 'Total budget limits'}</span>
                <strong className={spendingReady && remaining < 0 ? 'budgets-over' : ''}>{formatCurrency(spendingReady ? Math.abs(remaining) : totalLimit)}</strong>
                <span>Budgeted categories</span><strong>{budgetedCategories.size}</strong>
              </div>
            </div>
            {monthlyFeedback && <Alert className="budgets-feedback" type={monthlyFeedback.type} showIcon title={monthlyFeedback.message} />}
            <p className="budgets-summary-note">Spending includes expenses in budgeted categories for {periodLabel}. Expenses in other categories are excluded.</p>
            {budgetedCategories.size < budgets.length && <p className="budgets-summary-note">Multiple limits exist for the same category. Limits are added together; monthly spending counts each category once.</p>}
          </>}
        </Card>}
        {categoryPanel}
      </div>
    </>}
    {editor && <BudgetForm key={editor.budget?.id ?? 'new'} budget={editor.budget} categories={categories} month={month} year={year} onClose={() => setEditor(null)} onSaved={saved} />}
    <Modal open={Boolean(remove)} title="Delete budget?" onCancel={() => { if (!deletePending) setRemove(null) }}
      closable={!deletePending} maskClosable={!deletePending} keyboard={!deletePending}
      footer={<><Button disabled={deletePending} onClick={() => setRemove(null)}>Cancel</Button><Button type="primary" danger loading={deletePending} aria-label="Delete Budget" onClick={confirmDelete}>Delete Budget</Button></>}>
      <p>Delete the {remove?.category.name} budget{remove ? ` of ${formatCurrency(remove.amount)} for ${formatMonth(`${remove.year}-${String(remove.month).padStart(2, '0')}`)}` : ''}? Your transactions will stay unchanged.</p>
      {deleteError && <Alert type="error" showIcon role="alert" title="Unable to delete budget" description={deleteError} />}
    </Modal>
  </div>
}
