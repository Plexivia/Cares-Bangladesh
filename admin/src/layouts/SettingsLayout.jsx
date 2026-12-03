import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/store/useAuthStore';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminHeader } from '@/components/layout/AdminHeader';
import SettingsSidebar from '@/components/layout/SettingsSidebar';
import { Toaster } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';

// Standalone Settings Workspace layout with dedicated SettingsSidebar
const SettingsLayout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [lang, setLang] = useState('EN');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <DashboardLayout
        sidebar={<SettingsSidebar onOpenLogoutConfirm={() => setShowLogoutConfirm(true)} />}
        header={<AdminHeader lang={lang} setLang={setLang} />}
        toasts={<Toaster />}
      >
        <Outlet context={{ lang }} />
      </DashboardLayout>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-black/10 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-black">Confirm Sign Out</h3>
            <p className="mt-2 text-sm text-black/60">
              Are you sure you want to log out of the admin panel?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <Button variant="cancel" onClick={() => setShowLogoutConfirm(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  handleLogout();
                }}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SettingsLayout;
