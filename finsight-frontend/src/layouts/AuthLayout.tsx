import { CheckOutlined, SafetyOutlined } from '@ant-design/icons'
import { Outlet, useLocation } from 'react-router-dom'
import LoginVisualLayout from './LoginVisualLayout'
import Brand from '../components/Brand'
export default function AuthLayout() {
  const location = useLocation()
  if (location.pathname === '/login') return <LoginVisualLayout />
  return <div className="auth-layout"><aside className="auth-story"><Brand /><div className="story-content"><span className="eyebrow">A LITTLE CLARITY. A BETTER EVERYDAY.</span><h1>Spend Smarter.<br />Live Better.</h1><p>Make room for what matters. Bring your spending, budgets, and financial goals into focus with FinSight.</p><div className="story-features">{['Know where your money goes', 'Build budgets that work for you', 'See the bigger picture'].map(text => <div key={text}><CheckOutlined />{text}</div>)}</div><div className="story-note"><SafetyOutlined /><span>Your next chapter starts with<br /><strong>a clearer view of your finances.</strong></span></div></div><span className="story-footer">Small steps today. More possibilities tomorrow.</span></aside><main className="auth-main"><div className="mobile-brand"><Brand /><p>Spend Smarter. Live Better.</p></div><div className="auth-card"><Outlet /></div><p className="auth-footer">FinSight ? Personal finance, made personal.</p></main></div>
}
