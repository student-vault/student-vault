import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useRealtimeStudents } from '../../hooks/useRealtimeStudents';
import { useIdleLogout } from '../../hooks/useIdleLogout';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useRealtimeStudents();
  useIdleLogout();

  return (
    <div className="flex min-h-screen bg-surface-muted">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
