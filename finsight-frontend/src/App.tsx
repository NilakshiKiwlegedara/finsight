import { App as AntApp, ConfigProvider } from 'antd'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import AuthLayout from './layouts/AuthLayout'
import AppLayout from './layouts/AppLayout'
import AuthPage from './pages/auth/AuthPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import TransactionsPage from './pages/transactions/TransactionsPage'
import BudgetsPage from './pages/budgets/BudgetsPage'
import AnalyticsPage from './pages/analytics/AnalyticsPage'
import CategoriesPage from './pages/categories/CategoriesPage'
import ProfilePage from './pages/profile/ProfilePage'
export default function App() {
  return <ConfigProvider theme={{ token: { colorPrimary: '#32765d', colorSuccess: '#32765d', colorText: '#203a30', borderRadius: 12, fontFamily: 'Inter, system-ui, sans-serif', controlHeightLG: 48 } }}><AntApp><BrowserRouter><Routes>
    <Route element={<AuthLayout />}><Route path="/login" element={<AuthPage key="login" mode="login" />} /><Route path="/register" element={<AuthPage key="register" mode="register" />} /></Route>
    <Route element={<ProtectedRoute />}><Route element={<AppLayout />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/transactions" element={<TransactionsPage />} /><Route path="/budgets" element={<BudgetsPage />} /><Route path="/analytics" element={<AnalyticsPage />} /><Route path="/categories" element={<CategoriesPage />} /><Route path="/profile" element={<ProfilePage />} /></Route></Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes></BrowserRouter></AntApp></ConfigProvider>
}
