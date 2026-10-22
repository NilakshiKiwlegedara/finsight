import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, App, Button, Card, Empty, Input, Modal, Select, Space, Table, Tag, Tooltip } from 'antd'
import type { TableColumnsType } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { deleteTransaction, getCategories, getTransactions } from '../../services/transactions'
import type { Category, Transaction } from '../../types/transactions'
import type { TransactionType } from '../../types/dashboard'
import { errorMessage } from '../../utils/apiError'
import { formatCurrency, formatDate } from '../../utils/format'
import TransactionForm from '../../components/transactions/TransactionForm'
type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; transactions: Transaction[]; categories: Category[] }
const PAGE_SIZE = 20
function currentMonthRange() {
  const today = new Date()
  const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  return { start: `${month}-01`, end: `${month}-${String(today.getDate()).padStart(2, '0')}` }
}
export default function TransactionsPage() {
  const { message } = App.useApp()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [request, setRequest] = useState(0)
  const mounted = useRef(false)
  const deleting = useRef(false)
  const [search, setSearch] = useState('')
  const [type, setType] = useState<TransactionType | undefined>()
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [initialRange] = useState(currentMonthRange)
  const [start, setStart] = useState(initialRange.start)
  const [end, setEnd] = useState(initialRange.end)
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<{ transaction?: Transaction } | null>(null)
  const [remove, setRemove] = useState<Transaction | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getTransactions(controller.signal), getCategories(controller.signal)]).then(([transactions, categories]) => {
      if (!controller.signal.aborted) setState({ status: 'ready', transactions, categories })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [request])
  const categories = state.status === 'ready' ? state.categories : []
  const invalidDates = Boolean(start && end && start > end)
  const filtered = useMemo(() => {
    if (state.status !== 'ready' || invalidDates) return []
    const query = search.trim().toLocaleLowerCase()
    return state.transactions.filter(item => (!type || item.type === type) && (!categoryId || item.category.id === categoryId) && (!start || item.date >= start) && (!end || item.date <= end) && (!query || `${item.description ?? ''} ${item.category.name}`.toLocaleLowerCase().includes(query))).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  }, [state, search, type, categoryId, start, end, invalidDates])
  function reload() { setState({ status: 'loading' }); setPage(1); setRequest(value => value + 1) }
  function refresh() {
    const range = currentMonthRange()
    setSearch('')
    setType(undefined)
    setCategoryId(undefined)
    setStart(range.start)
    setEnd(range.end)
    reload()
  }
  function saved(transaction: Transaction) {
    if (!mounted.current) return
    setState(current => current.status === 'ready' ? { ...current, transactions: [...current.transactions.filter(item => item.id !== transaction.id), transaction] } : current)
    setPage(1)
    setEditor(null)
    void message.success(editor?.transaction ? 'Transaction updated.' : 'Transaction added.')
  }
  async function confirmDelete() {
    if (!remove || deleting.current) return
    const id = remove.id
    deleting.current = true
    setDeletePending(true)
    setDeleteError(null)
    try {
      await deleteTransaction(id)
      if (!mounted.current) return
      setState(current => current.status === 'ready' ? { ...current, transactions: current.transactions.filter(item => item.id !== id) } : current)
      setPage(1)
      setRemove(null)
      void message.success('Transaction deleted.')
    } catch (error: unknown) { if (mounted.current) setDeleteError(errorMessage(error)) }
    finally { deleting.current = false; if (mounted.current) setDeletePending(false) }
  }
  const columns: TableColumnsType<Transaction> = [
    { title: 'Date', dataIndex: 'date', width: 135, render: (value: string) => formatDate(value) },
    { title: 'Description', key: 'description', render: (_, item) => <span className="transaction-description">{item.description?.trim() || '—'}</span> },
    { title: 'Category', key: 'category', render: (_, item) => item.category.name },
    { title: 'Type', dataIndex: 'type', width: 90, render: (value: TransactionType) => <Tag color={value === 'INCOME' ? 'green' : 'red'}>{value === 'INCOME' ? 'Income' : 'Expense'}</Tag> },
    { title: 'Amount', key: 'amount', align: 'right', width: 170, render: (_, item) => <span className={`amount ${item.type === 'INCOME' ? 'income' : 'expense'}`}>{item.type === 'INCOME' ? '+' : '−'} {formatCurrency(item.amount)}</span> },
    { title: 'Actions', key: 'actions', width: 92, render: (_, item) => <Space size={0}><Tooltip title="Edit transaction"><Button type="text" icon={<EditOutlined />} aria-label={`Edit transaction ${item.id}`} onClick={() => setEditor({ transaction: item })} /></Tooltip><Tooltip title="Delete transaction"><Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete transaction ${item.id}`} onClick={() => { setDeleteError(null); setRemove(item) }} /></Tooltip></Space> },
  ]
  function categoryCreated(category: Category) {
    if (mounted.current) setState(current => current.status === 'ready' ? { ...current, categories: [...current.categories, category] } : current)
  }
  const hasFilters = Boolean(search || type || categoryId || start || end)
  return <><div className="transactions-heading"><div><h1>Transactions</h1><p className="muted">Manage your income and expenses.</p></div><Space><Tooltip title="Refresh transactions"><Button icon={<ReloadOutlined />} aria-label="Refresh transactions" disabled={state.status === 'loading'} onClick={refresh} /></Tooltip><Button type="primary" icon={<PlusOutlined />} disabled={state.status !== 'ready'} onClick={() => setEditor({})}>Add Transaction</Button></Space></div>
    {state.status === 'error' ? <Alert type="error" showIcon role="alert" title="Unable to load transactions" description={state.message} action={<Button onClick={reload}>Try again</Button>} /> : <Card className="transactions-card"><div className="transaction-filters"><Input aria-label="Search transactions" prefix={<SearchOutlined />} placeholder="Search transactions..." value={search} allowClear onChange={event => { setSearch(event.target.value); setPage(1) }} /><Select aria-label="Filter transaction type" placeholder="All types" allowClear value={type} options={[{ value: 'INCOME', label: 'Income' }, { value: 'EXPENSE', label: 'Expense' }]} onChange={value => { setType(value); setCategoryId(undefined); setPage(1) }} /><Select aria-label="Filter transaction category" placeholder="All categories" allowClear value={categoryId} options={categories.filter(category => !type || category.type === type).map(category => ({ value: category.id, label: category.name }))} onChange={value => { setCategoryId(value); setPage(1) }} /><div className="transaction-date-filter"><label htmlFor="transaction-start">From</label><Input id="transaction-start" type="date" max={currentMonthRange().end} value={start} onChange={event => { if (!event.target.value || event.target.value <= currentMonthRange().end) { setStart(event.target.value); setPage(1) } }} /></div><div className="transaction-date-filter"><label htmlFor="transaction-end">To</label><Input id="transaction-end" type="date" max={currentMonthRange().end} value={end} onChange={event => { if (!event.target.value || event.target.value <= currentMonthRange().end) { setEnd(event.target.value); setPage(1) } }} /></div></div>
    <div className="transaction-results"><span role="status" aria-live="polite">{state.status === 'loading' ? 'Loading transactions…' : `${filtered.length} transaction${filtered.length === 1 ? '' : 's'}${hasFilters ? ' match your filters' : ''}`}</span>{hasFilters && <Button type="link" size="small" onClick={() => { setSearch(''); setType(undefined); setCategoryId(undefined); setStart(''); setEnd(''); setPage(1) }}>Clear filters</Button>}</div>
    {invalidDates && <Alert type="warning" showIcon role="alert" title="The start date must be on or before the end date." className="form-alert" />}
    {state.status === 'ready' && !categories.length && <Alert type="info" showIcon title="Your account has no categories yet" description="Choose Add Transaction to create your first category and record your income or expenses." className="form-alert" />}
    <Table<Transaction> columns={columns} dataSource={filtered} rowKey="id" loading={state.status === 'loading'} scroll={{ x: 820 }} pagination={{ current: Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))), pageSize: PAGE_SIZE, showSizeChanger: false, hideOnSinglePage: true, onChange: setPage }} locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={hasFilters ? 'No transactions match these filters.' : 'No transactions yet. Add your first income or expense.'} /> }} /></Card>}
    {editor && <TransactionForm key={editor.transaction?.id ?? 'new'} transaction={editor.transaction} categories={categories} onClose={() => setEditor(null)} onSaved={saved} onCategoryCreated={categoryCreated} />}
    <Modal open={Boolean(remove)} title="Delete transaction?" onCancel={() => { if (!deletePending) setRemove(null) }} closable={!deletePending} maskClosable={!deletePending} keyboard={!deletePending} footer={<><Button disabled={deletePending} onClick={() => setRemove(null)}>Cancel</Button><Button danger type="primary" loading={deletePending} onClick={confirmDelete}>Delete Transaction</Button></>}><p>This will permanently remove {remove?.description?.trim() || remove?.category.name || 'this transaction'}{remove ? ` (${formatCurrency(remove.amount)})` : ''} and update your financial totals.</p>{deleteError && <Alert type="error" showIcon role="alert" title="Unable to delete transaction" description={deleteError} />}</Modal>
  </>
}
