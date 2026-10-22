import { useEffect, useRef, useState } from 'react'
import { Alert, App, Button, Card, Descriptions, Form, Input, Skeleton } from 'antd'
import { ReloadOutlined, UserOutlined } from '@ant-design/icons'
import { getProfile, updateProfile } from '../../services/profile'
import type { Profile, ProfileLayoutContext, ProfileRequest } from '../../types/profile'
import { useOutletContext } from 'react-router-dom'
import { errorMessage } from '../../utils/apiError'
import './profile.css'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; profile: Profile }

export default function ProfilePage() {
  const { updateHeaderProfile } = useOutletContext<ProfileLayoutContext>()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [request, setRequest] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [form] = Form.useForm<ProfileRequest>()
  const { message } = App.useApp()
  const mounted = useRef(false)
  const pending = useRef(false)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => {
    const controller = new AbortController()
    getProfile(controller.signal).then(profile => {
      if (!controller.signal.aborted) {
        setState({ status: 'ready', profile })
        updateHeaderProfile(profile)
        form.setFieldsValue({ name: profile.name })
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: errorMessage(error) })
    })
    return () => controller.abort()
  }, [request, form, updateHeaderProfile])
  async function save(values: ProfileRequest) {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setSaveError(null)
    try {
      const profile = await updateProfile({ name: values.name.trim() })
      if (!mounted.current) return
      setState({ status: 'ready', profile })
      updateHeaderProfile(profile)
      form.setFieldsValue({ name: profile.name })
      void message.success('Full name updated.')
    } catch (error: unknown) { if (mounted.current) setSaveError(errorMessage(error)) }
    finally { pending.current = false; if (mounted.current) setSaving(false) }
  }
  return <section className="profile-page">
    <div className="dashboard-heading"><div><h1>Profile</h1><p className="muted">Manage your FinSight account details.</p></div></div>
    {state.status === 'loading' && <Card><Skeleton active paragraph={{ rows: 5 }} /></Card>}
    {state.status === 'error' && <Alert type="error" showIcon title="Unable to load your profile" description={state.message} action={<Button icon={<ReloadOutlined />} onClick={() => { setState({ status: 'loading' }); setRequest(value => value + 1) }}>Retry</Button>} />}
    {state.status === 'ready' && <div className="profile-grid">
      <Card title={<span><UserOutlined /> Personal details</span>}>
        <p className="muted">Update the full name associated with your account.</p>
        {saveError && <Alert className="profile-error" type="error" showIcon title={saveError} />}
        <Form form={form} layout="vertical" onFinish={save} disabled={saving} requiredMark={false}>
          <Form.Item name="name" label="Full name" rules={[{ required: true, whitespace: true, message: 'Enter your full name.' }, { max: 255, message: 'Use at most 255 characters.' }]}><Input autoComplete="name" maxLength={255} /></Form.Item>
          <Form.Item label="Email (read-only)" htmlFor="profile-email"><Input id="profile-email" value={state.profile.email} readOnly autoComplete="email" aria-describedby="profile-email-note" /><span id="profile-email-note" className="profile-note">Email changes are not available yet.</span></Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>Save changes</Button>
        </Form>
      </Card>
      <Card title="Account information">
        <Descriptions column={1} layout="vertical" items={[
          { key: 'name', label: 'Full name', children: state.profile.name },
          { key: 'email', label: 'Account email', children: state.profile.email },
        ]} />
        <p className="profile-note">Your financial records belong to this account.</p>
      </Card>
    </div>}
  </section>
}
