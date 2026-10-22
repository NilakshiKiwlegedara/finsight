import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Drawer, Dropdown, Grid, Menu } from 'antd'
import { BarChartOutlined, DashboardOutlined, LogoutOutlined, MenuOutlined, SwapOutlined, WalletOutlined, TagsOutlined, UserOutlined, DownOutlined } from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import LeafBrand from '../components/auth/LeafBrand'
import GrowthIllustration from '../components/auth/GrowthIllustration'
import { setToken } from '../utils/token'
import { getProfile } from '../services/profile'
import type { Profile, ProfileLayoutContext } from '../types/profile'
const items = [
  { key: '/dashboard', label: 'Dashboard', icon: <DashboardOutlined /> },
  { key: '/transactions', label: 'Transactions', icon: <SwapOutlined /> },
  { key: '/budgets', label: 'Budgets', icon: <WalletOutlined /> },
  { key: '/categories', label: 'Categories', icon: <TagsOutlined /> },
  { key: '/analytics', label: 'Analytics', icon: <BarChartOutlined /> },
  { key: '/profile', label: 'Profile', icon: <UserOutlined /> },
]
export default function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const profileRequest = useRef<AbortController | null>(null)
  const updateHeaderProfile = useCallback((updated: Profile) => {
    // A delayed initial request must not overwrite a newly saved name.
    profileRequest.current?.abort()
    setProfile(updated)
    setProfileLoading(false)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    profileRequest.current = controller
    getProfile(controller.signal).then(current => {
      if (!controller.signal.aborted) { setProfile(current); setProfileLoading(false) }
    }).catch(() => {
      if (!controller.signal.aborted) setProfileLoading(false)
    })
    return () => controller.abort()
  }, [])
  const screens = Grid.useBreakpoint()
  function signOut() { setToken(null); navigate('/login', { replace: true }) }
  const name = profile?.name ?? (profileLoading ? 'Loading…' : 'Account')
  const nameParts = profile?.name.trim().split(/\s+/).filter(Boolean) ?? []
  const initials = nameParts.length ? (nameParts[0][0] + (nameParts.length > 1 ? nameParts[nameParts.length - 1][0] : '')).toLocaleUpperCase() : null
  const accountMenu = {
    items: [
      { key: 'profile', label: 'My profile', icon: <UserOutlined /> },
      { key: 'sign-out', label: 'Sign out', icon: <LogoutOutlined /> },
    ],
    onClick: ({ key }: { key: string }) => key === 'profile' ? navigate('/profile') : signOut(),
  }
  const navigation = <><nav aria-label="Main navigation"><Menu mode="inline" items={items} selectedKeys={[location.pathname]} onClick={({ key }) => { navigate(key); setMenuOpen(false) }} /></nav><div className="sidebar-footer"><div className="sidebar-growth"><p>Small steps today,<br />a brighter tomorrow.</p><GrowthIllustration /></div><Button type="text" block icon={<LogoutOutlined />} onClick={signOut}>Sign out</Button></div></>
  return <div className="app-layout"><aside className="app-sidebar"><LeafBrand />{navigation}</aside><div className="app-workspace"><header className="app-header"><div className="mobile-app-brand"><Button type="text" icon={<MenuOutlined />} aria-label="Open navigation" onClick={() => setMenuOpen(true)} /><LeafBrand /></div><span className="desktop-app-title">Spend smarter. Live better.</span><div className="header-account"><Dropdown menu={accountMenu} trigger={['click']} placement="bottomRight"><button type="button" className="header-account-trigger" aria-label={`Account menu for ${name}`}><span className="account-avatar" aria-hidden="true">{initials ?? <UserOutlined />}</span><span className="header-account-name" title={profile?.name}>{name}</span><DownOutlined className="account-chevron" /></button></Dropdown></div></header><main className="app-content"><Outlet context={{ profile, updateHeaderProfile } satisfies ProfileLayoutContext} /></main></div><Drawer title={<LeafBrand />} placement="left" open={menuOpen && !screens.lg} onClose={() => setMenuOpen(false)} size={280}><div className="drawer-navigation">{navigation}</div></Drawer></div>
}
