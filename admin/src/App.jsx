import * as React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '@/routes/ProtectedRoute';
import AdminLayout from '@/components/layout/AdminLayout';
import SettingsLayout from '@/layouts/SettingsLayout';
import DashboardHome from '@/pages/DashboardHome';
import LeadsPage from '@/pages/LeadsPage';
import { LoginPage } from '@/pages/LoginPage';
import BlogPage from '@/pages/BlogPage';
import TeamPage from '@/pages/TeamPage';
import UsersPage from '@/pages/UsersPage';
import NotFoundPage from '@/pages/NotFoundPage';
import BusinessSettingsPage from '@/pages/settings/BusinessSettingsPage';
import CmsContentPage from '@/pages/settings/CmsContentPage';
import HeroSliderSettingsPage from '@/pages/settings/HeroSliderSettingsPage';
import SeoSettingsPage from '@/pages/settings/SeoSettingsPage';
import TemplatesSettingsPage from '@/pages/settings/TemplatesSettingsPage';
import AdminViewStylesPage from '@/pages/settings/AdminViewStylesPage';
import MetaPixelSettingsPage from '@/pages/settings/MetaPixelSettingsPage';
import { GlobalErrorBoundary } from '@/components/layout/GlobalErrorBoundary';
import { useAuth } from '@/store/useAuthStore';
import { Toaster } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { applyAppearance, readStoredAppearance, saveStoredAppearance } from '@/lib/appearance';

// Root application router mounting Admin and dedicated Settings workspaces
const App = () => {
  const fetchProfile = useAuth((state) => state.fetchProfile);

  React.useEffect(() => {
    const stored = readStoredAppearance();
    if (stored) applyAppearance(stored);

    if (localStorage.getItem('accessToken')) {
      fetchProfile();
      apiClient
        .get('/api/v1/settings/appearance')
        .then((res) => {
          const data = res.data?.data;
          if (data) {
            saveStoredAppearance(data);
            applyAppearance(data);
          }
        })
        .catch(() => {});
    }
  }, [fetchProfile]);

  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="leads" element={<LeadsPage />} />
              <Route path="home-slider" element={<HeroSliderSettingsPage />} />
              <Route path="blogs" element={<BlogPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="/admin/settings" element={<SettingsLayout />}>
              <Route index element={<Navigate to="business" replace />} />
              <Route path="business" element={<BusinessSettingsPage />} />
              <Route path="cms-content" element={<CmsContentPage />} />
              <Route path="hero-slider" element={<HeroSliderSettingsPage />} />
              <Route path="seo" element={<SeoSettingsPage />} />
              <Route path="templates" element={<TemplatesSettingsPage />} />
              <Route path="admin-view/styles" element={<AdminViewStylesPage />} />
              <Route path="meta-pixel" element={<MetaPixelSettingsPage />} />
              <Route path="*" element={<Navigate to="business" replace />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin.html" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>

      <Toaster position="top-right" richColors closeButton duration={5000} />
    </GlobalErrorBoundary>
  );
};

export default App;
