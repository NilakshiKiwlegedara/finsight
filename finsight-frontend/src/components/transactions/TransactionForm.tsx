import { useRef, useState } from 'react'
import { Alert, Button, Form, Input, InputNumber, Modal, Segmented, Select } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
import { createCategory, saveTransaction } from '../../services/transactions'
import type { Category, Transaction } from '../../types/transactions'
import type { TransactionType } from '../../types/dashboard'
import { errorMessage } from '../../utils/apiError'
interface Values { type: TransactionType; amount: string; categoryId?: number; date: string; description?: string }
function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export default function TransactionForm({ transaction, categories, onClose, onSaved, onCategoryCreated }: { transaction?: Transaction; categories: Category[]; onClose: () => void; onSaved: (transaction: Transaction) => void; onCategoryCreated: (category: Category) => void }) {
  const [form] = Form.useForm<Values>()
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const categoryPending = useRef(false)
  const type = Form.useWatch('type', form) ?? transaction?.type ?? 'EXPENSE'
  const choices = transaction && !categories.some(category => category.id === transaction.category.id)
    ? [...categories, transaction.category] : categories
  const available = choices.filter(category => category.type === type && (!category.archived || category.id === transaction?.category.id))
  async function addCategory() {
    if (categoryPending.current || !categoryName.trim()) return
    categoryPending.current = true
    setCreatingCategory(true)
    setError(null)
    try {
      const category = await createCategory(categoryName.trim(), type)
      onCategoryCreated(category)
      form.setFieldValue('categoryId', category.id)
      setCategoryName('')
    } catch (failure: unknown) { setError(errorMessage(failure)) }
    finally { categoryPending.current = false; setCreatingCategory(false) }
  }
  async function submit(values: Values) {
    if (pending.current || categoryPending.current) return
    pending.current = true
    setSaving(true)
    setError(null)
    try {
      const saved = await saveTransaction({ type: values.type, amount: Number(values.amount), date: values.date, description: values.description?.trim() || null, category: { id: values.categoryId! } }, transaction?.id)
      onSaved(saved)
    } catch (failure: unknown) { setError(errorMessage(failure)) }
    finally { pending.current = false; setSaving(false) }
  }
  return <Modal open title={transaction ? 'Edit Transaction' : 'Add Transaction'} onCancel={onClose} closable={!saving && !creatingCategory} maskClosable={!saving && !creatingCategory} keyboard={!saving && !creatingCategory} className="transaction-modal" width={480} footer={<><Button onClick={onClose} disabled={saving || creatingCategory}>Cancel</Button><Button type="primary" loading={saving} onClick={() => form.submit()} disabled={!available.length || creatingCategory}>{transaction ? 'Save Changes' : 'Add Transaction'}</Button></>}><Form form={form} layout="vertical" onFinish={submit} disabled={saving || creatingCategory} initialValues={{ type: transaction?.type ?? 'EXPENSE', amount: transaction ? String(transaction.amount) : undefined, categoryId: transaction?.category.id, date: transaction?.date ?? today(), description: transaction?.description ?? '' }}>
    {error && <Alert className="form-alert" type="error" showIcon title="Unable to complete request" description={error} role="alert" />}
    <Form.Item name="type" label="Type" rules={[{ required: true }]}><Segmented block options={[{ value: 'EXPENSE', label: 'Expense', icon: <ArrowDownOutlined /> }, { value: 'INCOME', label: 'Income', icon: <ArrowUpOutlined /> }]} onChange={() => form.setFieldValue('categoryId', undefined)} /></Form.Item>
    <Form.Item name="amount" label="Amount (LKR)" rules={[{ required: true, message: 'Enter an amount.' }, { validator: (_, value: string | undefined) => value && /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 ? Promise.resolve() : Promise.reject(new Error('Enter a positive amount with up to 10 digits and 2 decimal places.')) }]}><InputNumber stringMode controls={false} placeholder="0.00" style={{ width: '100%' }} /></Form.Item>
    <Form.Item name="categoryId" label="Category" rules={[{ required: true, message: 'Choose a category.' }, { validator: (_, value: number | undefined) => available.some(category => category.id === value) ? Promise.resolve() : Promise.reject(new Error('Choose a category matching the transaction type.')) }]}><Select showSearch optionFilterProp="label" placeholder="Select a category" options={available.map(category => ({ value: category.id, label: category.name + (category.archived ? ' (archived)' : '') }))} /></Form.Item>
    {!available.length && <div className="category-setup"><Alert type="info" showIcon title={`Create your first ${type === 'INCOME' ? 'income' : 'expense'} category`} description="Give it a name, such as Salary or Food, to get started." /><label htmlFor="new-transaction-category">Category name</label><Input id="new-transaction-category" value={categoryName} maxLength={255} placeholder={type === 'INCOME' ? 'Salary' : 'Food'} onChange={event => setCategoryName(event.target.value)} /><Button onClick={addCategory} loading={creatingCategory} disabled={!categoryName.trim() || saving}>Create category</Button></div>}
    <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Choose a date.' }, { validator: (_, value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number(value.slice(0, 4)) >= 1 ? Promise.resolve() : Promise.reject(new Error('Choose a valid date.')) }, { validator: (_, value: string) => !value || value <= today() ? Promise.resolve() : Promise.reject(new Error('Transaction date cannot be in the future. Choose today or an earlier date.')) }]}><Input type="date" max={today()} /></Form.Item>
    <Form.Item name="description" label="Description (optional)" rules={[{ max: 255, message: 'Use up to 255 characters.' }]}><Input.TextArea placeholder="What was this transaction for?" maxLength={255} showCount rows={3} /></Form.Item>
  </Form></Modal>
}
