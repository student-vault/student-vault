import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TableSkeleton, EmptyState } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

const ACTION_LABELS = {
  LOGIN: 'Logged in',
  LOGOUT: 'Logged out',
  LOGIN_FAILED: 'Failed login attempt',
  CREATE_STUDENT: 'Created student',
  UPDATE_STUDENT: 'Updated student',
  DELETE_STUDENT: 'Deleted student',
  VIEW_STUDENT_CREDENTIAL: 'Viewed stored credential',
  EXPORT_STUDENTS: 'Exported students',
  BULK_DELETE_STUDENTS: 'Bulk-deleted students',
  CREATE_USER: 'Created user',
  UPDATE_USER: 'Updated user',
  DELETE_USER: 'Deleted user',
  UPDATE_SETTINGS: 'Updated settings',
  CREATE_BACKUP: 'Created backup',
  RESTORE_BACKUP: 'Restored backup',
};

const PAGE_SIZE = 50;

export function ActivityLogPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['activity-log', page],
    queryFn: async () =>
      (await api.get('/api/activity-log', { params: { page, pageSize: PAGE_SIZE } })).data,
    keepPreviousData: true,
  });

  const logs = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-5xl pb-16">
      <h1 className="font-display text-xl font-semibold text-ink-900">Activity Log</h1>
      <p className="mt-1 text-sm text-ink-500">
        A complete, tamper-evident record of who did what and when.
      </p>

      <div className="mt-6 overflow-x-auto rounded-card bg-white shadow-card">
        {isLoading ? (
          <TableSkeleton rows={10} cols={5} />
        ) : logs.length === 0 ? (
          <EmptyState title="No activity recorded yet" />
        ) : (
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-surface-card">
              <tr>
                {['Time', 'User', 'Action', 'Target', 'IP Address'].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-ink-900">
                    {log.user?.fullName || 'System'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">
                    {ACTION_LABELS[log.action] || log.action}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-500">
                    {log.targetType || '—'} {log.details ? `· ${log.details}` : ''}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-500">{log.ipAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!isLoading && logs.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink-500">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
