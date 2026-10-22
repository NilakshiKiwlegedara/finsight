import { useEffect, useRef, useState } from 'react'
import { Alert, App, Button, Card, Empty, Input, Modal, Select, Space, Table, Tag, Tooltip } from 'antd'
import type { TableColumnsType } from 'antd'
import { EditOutlined, InboxOutlined, LockOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import type { Category } from '../../types/categories'
import type { TransactionType } from '../../types/dashboard'
import { archiveCategory, getAllCategories } from '../../services/categories'
import CategoryForm from '../../components/categories/CategoryForm'
import { errorMessage } from '../../utils/apiError'
import './categories.css'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; categories: Category[] }
export default function CategoriesPage() {
  const { message } = App.useApp()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [request, setRequest] = useState(0)
  const [search, setSearch] = useState('')
  const [type, setType] = useState<TransactionType | undefined>()
  const [status, setStatus] = useState('active')
  const [editor, setEditor] = useState<{ category?: Category } | null>(null)
  const [archive, setArchive] = useState<Category | null>(null)
  const [archiving, setArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState<string | null>(null)
  const mounted = useRef(false)
  const pending = useRef(false)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => {
    const controller = new AbortController()
    getAllCategories(controller.signal).then(categories => {
      if (!controller.signal.aborted) setState({ status: 'ready', categories })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [request])
  function refresh() { setState({ status: 'loading' }); setRequest(value => value + 1) }
  function update(category: Category) {
    setState(current => current.status === 'ready' ? { ...current, categories: [...current.categories.filter(item => item.id !== category.id), category] } : current)
  }
  function saved(category: Category) {
    if (!mounted.current) return
    update(category)
    setEditor(null)
    setStatus('active')
    setSearch('')
    setType(undefined)
    void message.success(editor?.category ? 'Category updated.' : 'Category added.')
  }
  async function confirmArchive() {
    if (!archive || pending.current) return
    pending.current = true
    setArchiving(true)
    setArchiveError(null)
    try {
      const category = await archiveCategory(archive.id)
      if (!mounted.current) return
      update(category)
      setArchive(null)
      void message.success('Category archived. Existing records are preserved.')
    } catch (error: unknown) { if (mounted.current) setArchiveError(errorMessage(error)) }
    finally { pending.current = false; if (mounted.current) setArchiving(false) }
  }
  const filtered = state.status === 'ready' ? state.categories.filter(category =>
    (!type || category.type === type) && (status === 'all' || category.archived === (status === 'archived'))
    && category.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id) : []
  const columns: TableColumnsType<Category> = [
    { title: 'Category name', dataIndex: 'name', render: (name: string) => <strong className="categories-name">{name}</strong> },
    { title: 'Type', dataIndex: 'type', width: 110, render: (value: TransactionType) => <Tag color={value === 'INCOME' ? 'green' : 'red'}>{value === 'INCOME' ? 'Income' : 'Expense'}</Tag> },
    { title: 'Status', key: 'status', width: 120, render: (_, category) => category.default ? <Tag icon={<LockOutlined />}>Default</Tag> : <Tag color={category.archived ? 'default' : 'blue'}>{category.archived ? 'Archived' : 'Custom'}</Tag> },
    { title: 'Actions', key: 'actions', width: 120, render: (_, category) => category.default || category.archived ? <span className="categories-note">{category.default ? 'Protected' : 'Archived'}</span> : <Space size={0}>
      <Tooltip title="Edit category"><Button type="text" icon={<EditOutlined />} aria-label={`Edit category ${category.id}`} onClick={() => setEditor({ category })} /></Tooltip>
      <Tooltip title="Archive category"><Button type="text" icon={<InboxOutlined />} aria-label={`Archive category ${category.id}`} onClick={() => { setArchiveError(null); setArchive(category) }} /></Tooltip>
    </Space> },
  ]
  return <div className="categories-page">
    <div className="categories-heading"><div><h1>Categories</h1><p>Organize your income and expenses.</p></div><Space>
      <Button icon={<ReloadOutlined />} aria-label="Refresh categories" disabled={state.status === 'loading'} onClick={refresh} />
      <Button type="primary" icon={<PlusOutlined />} aria-label="Add Category" disabled={state.status !== 'ready'} onClick={() => setEditor({})}>Add Category</Button>
    </Space></div>
    <p className="categories-note">Default categories are protected. Archive custom categories to stop using them for new entries while keeping past records.</p>
    {state.status === 'error' ? <Alert type="error" role="alert" showIcon title="Unable to load categories" description={state.message} action={<Button onClick={refresh}>Try again</Button>} />
      : <Card className="categories-panel">
        <div className="categories-filters">
          <Input aria-label="Search categories" prefix={<SearchOutlined />} placeholder="Search categories..." allowClear value={search} onChange={event => setSearch(event.target.value)} />
          <Select aria-label="Category type filter" placeholder="All types" allowClear value={type} onChange={setType} options={[{ value: 'INCOME', label: 'Income' }, { value: 'EXPENSE', label: 'Expense' }]} />
          <Select aria-label="Category status filter" value={status} onChange={setStatus} options={[{ value: 'active', label: 'Active' }, { value: 'archived', label: 'Archived' }, { value: 'all', label: 'All categories' }]} />
        </div>
        <Table<Category> columns={columns} dataSource={filtered} rowKey="id" loading={state.status === 'loading'} scroll={{ x: 560 }} pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }} locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No categories match this view." /> }} />
      </Card>}
    {editor && <CategoryForm key={editor.category?.id ?? 'new'} category={editor.category} onClose={() => setEditor(null)} onSaved={saved} />}
    <Modal open={Boolean(archive)} title="Archive category?" onCancel={() => { if (!archiving) setArchive(null) }} closable={!archiving} maskClosable={!archiving} keyboard={!archiving}
      footer={<><Button disabled={archiving} onClick={() => setArchive(null)}>Cancel</Button><Button type="primary" aria-label="Archive Category" loading={archiving} onClick={confirmArchive}>Archive Category</Button></>}>
      <p>{archive?.name} will no longer be available for new transactions or budgets. Existing records and reports will keep this category.</p>
      {archiveError && <Alert type="error" role="alert" showIcon title="Unable to archive category" description={archiveError} />}
    </Modal>
  </div>
}
