import * as React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from '@/routes/ProtectedRoute'
import AdminLayout from '@/components/layout/AdminLayout'
import DashboardHome from '@/pages/DashboardHome'
import { LoginPage } from '@/pages/LoginPage'
import BlogPage from '@/pages/BlogPage'
import HomeSliderPage from '@/pages/HomeSliderPage'
import TeamPage from '@/pages/TeamPage'
import UsersPage from '@/pages/UsersPage'
import SettingsPage from '@/pages/SettingsPage'
import NotFoundPage from '@/pages/NotFoundPage'
import { GlobalErrorBoundary } from '@/components/layout/GlobalErrorBoundary'
import { useAuth } from '@/store/useAuthStore'
import { Toaster } from '@/components/ui/toast'

export default function App() {
  const fetchProfile = useAuth((state) => state.fetchProfile)

  React.useEffect(() => {
    if (localStorage.getItem('accessToken')) {
      fetchProfile()
    }
  }, [fetchProfile])

  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="home-slider" element={<HomeSliderPage />} />
              <Route path="blogs" element={<BlogPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          {/* Root redirect */}
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin.html" element={<Navigate to="/admin" replace />} />

          {/* Global Fallback Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>

      {/* Toast notifications container */}
      <Toaster />
    </GlobalErrorBoundary>
  )
}
