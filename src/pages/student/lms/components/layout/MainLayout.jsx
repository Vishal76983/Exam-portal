import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="student-lms-root min-h-screen flex bg-surface-bg text-navy">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        <footer className="bg-navy text-slate-300 text-xs py-3.5 px-6 border-t border-white/10 border-l border-white/10">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>
              &copy; 2026{' '}
              <span className="font-semibold text-[#60A5FA]">
                Streamline Tech Erp
              </span>
            </p>
            <p className="text-slate-300">Pune Main &bull; Mumbai &bull; Bangalore</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
