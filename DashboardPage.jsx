import { useQuery } from '@tanstack/react-query';
import { Users, UserPlus, RefreshCw, DatabaseBackup } from 'lucide-react';
import { api } from '../lib/api';
import { Skeleton } from '../components/ui/Skeleton';

function formatRelativeTime(dateStr) {
  if (!dateStr) return 'Never';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const ACTION_LABELS = {
  LOGIN: 'logged in',
  LOGOUT: 'logged out',
  LOGIN_FAILED: 'failed to log in',
  CREATE_STUDENT: 'added a student',
  UPDATE_STUDENT: 'updated a student',
  DELETE_STUDENT: 'deleted a student',
  VIEW_STUDENT_CREDENTIAL: 'viewed a stored credential',
  EXPORT_STUDENTS: 'exported students',
  BULK_DELETE_STUDENTS: 'bulk-deleted students',
  CREATE_USER: 'created a user',
  UPDATE_USER: 'updated a user',
  DELETE_USER: 'deleted a user',
  UPDATE_SETTINGS: 'updated settings',
  CREATE_BACKUP: 'created a backup',
  RESTORE_BACKUP: 'restored a backup',
};

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-card bg-white p-5 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-control bg-navy-50 text-navy-500">
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs font-medium text-ink-500">{label}</p>
          <p className="font-display text-xl font-semibold text-ink-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => (await api.get('/api/dashboard/stats')).data,
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-xl font-semibold text-ink-900">Dashboard</h1>
      <p className="mt-1 text-sm text-ink-500">An overview of student records and recent activity.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-card" />)
        ) : (
          <>
            <StatCard icon={Users} label="Total Students" value={data.totalStudents} />
            <StatCard icon={UserPlus} label="Added Today" value={data.addedToday} />
            <StatCard icon={RefreshCw} label="Updated Today" value={data.updatedToday} />
            <StatCard
              icon={DatabaseBackup}
              label="Last Backup"
              value={formatRelativeTime(data.lastBackupAt)}
            />
          </>
        )}
      </div>

      <div className="mt-6 rounded-card bg-white shadow-card">
        <div className="border-b border-surface-border px-5 py-4">
          <h2 className="text-sm font-semibold text-ink-900">Recent Activity</h2>
        </div>
        <div className="divide-y divide-surface-border">
          {isLoading &&
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="px-5 py-3">
                <Skeleton className="h-5 w-2/3" />
              </div>
            ))}
          {!isLoading && data.recentActivity.length === 0 && (
            <p className="px-5 py-6 text-center text-sm text-ink-500">No activity yet.</p>
          )}
          {!isLoading &&
            data.recentActivity.map((log) => (
              <div key={log.id} className="flex items-center justify-between px-5 py-3">
                <p className="text-sm text-ink-700">
                  <span className="font-medium text-ink-900">
                    {log.user?.fullName || 'System'}
                  </span>{' '}
                  {ACTION_LABELS[log.action] || log.action.toLowerCase()}
                </p>
                <span className="text-xs text-ink-400">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
