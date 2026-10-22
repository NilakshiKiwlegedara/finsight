import { useRef, useState } from 'react'
import { Alert, Button, Form, InputNumber, Modal, Select } from 'antd'
import { saveBudget } from '../../services/budgets'
import type { Budget } from '../../types/budgets'
import type { Category } from '../../types/transactions'
import { errorMessage } from '../../utils/apiError'

interface Values { amount: string; month: number; year: number; categoryId: number }
interface Props {
  budget?: Budget
  categories: Category[]
  month: number
  year: number
  onClose: () => void
  onSaved: (budget: Budget) => void
}

const months = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, index, 1))),
}))

export default function BudgetForm({ budget, categories, month, year, onClose, onSaved }: Props) {
  const [form] = Form.useForm<Values>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef(false)
  const available = categories.filter(category => category.type === 'EXPENSE' && !category.archived)
  const currentCategoryAvailable = !budget || available.some(category => category.id === budget.category.id)

  async function submit(values: Values) {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError(null)
    try {
      const saved = await saveBudget({
        amount: Number(values.amount), month: values.month, year: values.year,
        category: { id: values.categoryId },
      }, budget?.id)
      onSaved(saved)
    } catch (failure: unknown) {
      setError(errorMessage(failure))
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return <Modal open title={budget ? 'Edit Budget' : 'Add Budget'} className="budget-form-modal"
    width={460} onCancel={onClose} closable={!saving} maskClosable={!saving} keyboard={!saving}
    footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button>
      <Button type="primary" aria-label={budget ? 'Save Changes' : 'Add Budget'} loading={saving} disabled={!available.length} onClick={() => form.submit()}>
        {budget ? 'Save Changes' : 'Add Budget'}
      </Button></>}>
    <Form form={form} layout="vertical" disabled={saving} onFinish={submit}
      initialValues={{ amount: budget ? String(budget.amount) : undefined, categoryId: currentCategoryAvailable ? budget?.category.id : undefined, month: budget?.month ?? month, year: budget?.year ?? year }}>
      {error && <Alert type="error" showIcon role="alert" className="form-alert" title="Unable to save budget" description={error} />}
      {!available.length && <Alert type="info" showIcon className="form-alert" title="No active expense categories available" description="Create an Expense category on the Categories page, then refresh Budgets." />}
      {!currentCategoryAvailable && <Alert type="warning" showIcon className="form-alert" title="Choose an active Expense category to save changes" description="This budget's existing category is archived or is not an Expense category. The historical record remains unchanged until you save." />}
      <Form.Item name="categoryId" label="Category" rules={[
        { required: true, message: 'Choose a category.' },
        { validator: (_, value: number) => available.some(category => category.id === value) ? Promise.resolve() : Promise.reject(new Error('Choose an active Expense category.')) },
      ]}>
        <Select showSearch optionFilterProp="label" placeholder="Select a category"
          options={available.map(category => ({ value: category.id, label: `${category.name} (Expense)` }))} />
      </Form.Item>
      <Form.Item name="amount" label="Budget amount (LKR)" rules={[
        { required: true, message: 'Enter a budget amount.' },
        { validator: (_, value: string | undefined) => value && /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0
          ? Promise.resolve() : Promise.reject(new Error('Use a positive amount with up to 10 digits and 2 decimal places.')) },
      ]}>
        <InputNumber stringMode controls={false} placeholder="0.00" style={{ width: '100%' }} />
      </Form.Item>
      <div className="budget-form-period">
        <Form.Item name="month" label="Month" rules={[{ required: true, message: 'Choose a month.' }]}>
          <Select options={months} />
        </Form.Item>
        <Form.Item name="year" label="Year" rules={[
          { required: true, message: 'Enter a year.' },
          { type: 'integer', min: 1900, max: 2100, message: 'Use a whole year from 1900 to 2100.' },
        ]}>
          <InputNumber controls={false} style={{ width: '100%' }} />
        </Form.Item>
      </div>
      <p className="budget-form-note">Progress counts expenses in the selected category and month. Income transactions do not count as spending.</p>
    </Form>
  </Modal>
}
