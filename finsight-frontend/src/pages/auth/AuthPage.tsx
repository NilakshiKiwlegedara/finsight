import { useState } from 'react'
import { Alert, Button, Form, Input } from 'antd'
import { ArrowRightOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login, register } from '../../services/auth'
import { errorMessage } from '../../utils/apiError'
import { getToken, setToken } from '../../utils/token'
import type { RegistrationRequest } from '../../types/auth'
interface FormValues extends RegistrationRequest { confirmPassword?: string }
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form] = Form.useForm<FormValues>()
  async function submit(values: FormValues) {
    setLoading(true); setError(null)
    try {
      const email = values.email.trim()
      if (isRegister) {
        await register({ name: values.name.trim(), email, password: values.password })
        navigate('/login', { replace: true, state: { registered: true } })
      } else {
        const { token } = await login({ email, password: values.password })
        setToken(token)
        if (!getToken()) { setToken(null); throw new Error('Invalid login response') }
        navigate('/dashboard', { replace: true })
      }
    } catch (err: unknown) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }
  const state: unknown = location.state
  const registered = typeof state === 'object' && state !== null && 'registered' in state && state.registered === true
  return <>{isRegister && <span className="eyebrow">START YOUR JOURNEY</span>}<h2>{isRegister ? 'Create your account' : 'Welcome Back'}</h2><p className="form-intro">{isRegister ? 'A fresh perspective on your finances starts here.' : 'Sign in to continue to FinSight'}</p>
    {registered && !isRegister && <Alert className="form-alert" type="success" showIcon title="Account created. Sign in to get started." />}
    {error && <Alert className="form-alert" type="error" showIcon title={error} role="alert" />}
    <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} size="large" disabled={loading}>
      {isRegister && <Form.Item label="Full name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter your full name.' }, { max: 255, message: 'Name must be 255 characters or fewer.' }]}><Input prefix={<UserOutlined />} placeholder="Your full name" autoComplete="name" /></Form.Item>}
      <Form.Item label={isRegister ? "Email address" : "Email"} name="email" rules={[{ required: true, message: 'Enter your email address.' }, { type: 'email', message: 'Enter a valid email address.', transform: (value: string) => value?.trim() }, { max: 254, message: 'Email must be 254 characters or fewer.' }]}><Input prefix={isRegister ? <MailOutlined /> : undefined} placeholder={isRegister ? "you@example.com" : "Enter your email"} autoComplete="email" /></Form.Item>
      <Form.Item label="Password" name="password" extra={isRegister ? 'Use at least 8 characters (up to 72 UTF-8 bytes).' : undefined} rules={[{ required: true, whitespace: true, message: 'Enter your password.' }, { min: isRegister ? 8 : 1, message: 'Use at least 8 characters.' }, { validator: (_, value: string | undefined) => !value || new TextEncoder().encode(value).length <= 72 ? Promise.resolve() : Promise.reject(new Error('Password must not exceed 72 UTF-8 bytes.')) }]}><Input.Password prefix={isRegister ? <LockOutlined /> : undefined} placeholder={isRegister ? 'Create a password' : 'Enter your password'} autoComplete={isRegister ? 'new-password' : 'current-password'} /></Form.Item>
      {isRegister && <Form.Item label="Confirm password" name="confirmPassword" dependencies={['password']} rules={[{ required: true, message: 'Confirm your password.' }, { validator: (_, value: string) => !value || value === form.getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Passwords do not match.')) }]}><Input.Password prefix={<LockOutlined />} placeholder="Re-enter your password" autoComplete="new-password" /></Form.Item>}
      <Button type="primary" htmlType="submit" block loading={loading} icon={isRegister ? <ArrowRightOutlined /> : undefined} iconPlacement="end">{isRegister ? 'Create account' : 'Sign In'}</Button>
    </Form><p className="switch-auth">{isRegister ? 'Already have an account?' : "Don't have an account?"} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Sign Up'}</Link></p></>
}
