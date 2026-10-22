import { useRef, useState } from 'react'
import { Alert, Button, Form, Input, Modal, Select } from 'antd'
import type { Category, CategoryRequest } from '../../types/categories'
import { saveCategory } from '../../services/categories'
import { errorMessage } from '../../utils/apiError'

export default function CategoryForm({ category, onClose, onSaved }: {
  category?: Category; onClose: () => void; onSaved: (category: Category) => void
}) {
  const [form] = Form.useForm<CategoryRequest>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef(false)
  async function submit(values: CategoryRequest) {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError(null)
    try { onSaved(await saveCategory({ name: values.name.trim(), type: values.type }, category?.id)) }
    catch (failure: unknown) { setError(errorMessage(failure)) }
    finally { pending.current = false; setSaving(false) }
  }
  return <Modal open title={category ? 'Edit Category' : 'Add Category'} className="category-form-modal"
    width={440} onCancel={onClose} closable={!saving} maskClosable={!saving} keyboard={!saving}
    footer={<><Button disabled={saving} onClick={onClose}>Cancel</Button>
      <Button type="primary" aria-label={category ? 'Save Changes' : 'Add Category'} loading={saving} onClick={() => form.submit()}>{category ? 'Save Changes' : 'Add Category'}</Button></>}>
    <Form form={form} layout="vertical" disabled={saving} onFinish={submit} initialValues={{ name: category?.name ?? '', type: category?.type ?? 'EXPENSE' }}>
      {error && <Alert className="form-alert" role="alert" type="error" showIcon title="Unable to save category" description={error} />}
      <Form.Item name="name" label="Category name" rules={[{ required: true, whitespace: true, message: 'Enter a category name.' }, { max: 255, message: 'Use up to 255 characters.' }]}>
        <Input maxLength={255} placeholder="Enter a category name" />
      </Form.Item>
      <Form.Item name="type" label="Type" rules={[{ required: true, message: 'Choose a type.' }]}>
        <Select options={[{ value: 'EXPENSE', label: 'Expense' }, { value: 'INCOME', label: 'Income' }]} />
      </Form.Item>
      {category && <p className="categories-note">You can rename this category. Its type can only change if no transactions or budgets use it.</p>}
    </Form>
  </Modal>
}
