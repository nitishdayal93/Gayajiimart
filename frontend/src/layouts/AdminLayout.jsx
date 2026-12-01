import { useState, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import AdminLoadingState from '../components/admin/AdminLoadingState';
import SEO from '../components/SEO';

const AdminLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8EEF6]/60 font-sans text-[#400849] flex flex-col">
      <SEO title="Admin Console" noindex={true} />
      {/* Admin Sidebar (Desktop fixed 260px, Mobile Drawer) */}
      <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Admin Wrapper */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0 transition-all duration-300">
        {/* Admin Header */}
        <AdminHeader setMobileOpen={setMobileOpen} />

        {/* Page Content Container with Smooth Local Suspense */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          <Suspense fallback={<AdminLoadingState message="Loading module..." />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;