import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DatabaseBackup, RotateCcw, Save } from 'lucide-react';
import { api } from '../lib/api';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [creatingBackup, setCreatingBackup] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/api/settings')).data.data,
    onSuccess: (d) => !form && setForm(d),
  });

  const { data: backups, isLoading: backupsLoading } = useQuery({
    queryKey: ['backups'],
    queryFn: async () => (await api.get('/api/backups')).data.data,
  });

  const current = form || settings;

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/api/settings', current);
      toast.success('Settings saved.');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackupNow = async () => {
    setCreatingBackup(true);
    try {
      await api.post('/api/backups');
      toast.success('Backup created.');
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Backup failed.');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRestore = async () => {
    try {
      await api.post(`/api/backups/${restoreTarget.id}/restore`);
      toast.success('Backup restored.');
      setRestoreTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Restore failed.');
    }
  };

  if (isLoading || !current) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-16">
      <h1 className="font-display text-xl font-semibold text-ink-900">Settings</h1>

      <div className="rounded-card bg-white p-6 shadow-card">
        <h2 className="text-sm font-semibold text-ink-900">Company</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Company Name"
            value={current.companyName || ''}
            onChange={(e) => setForm({ ...current, companyName: e.target.value })}
          />
          <Input
            label="Logo URL"
            placeholder="https://…"
            value={current.logoUrl || ''}
            onChange={(e) => setForm({ ...current, logoUrl: e.target.value })}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ink-700">Accent Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={current.accentColor || '#1E3A8A'}
                onChange={(e) => setForm({ ...current, accentColor: e.target.value })}
                className="h-10 w-14 cursor-pointer rounded-control border border-surface-border"
              />
              <span className="text-sm text-ink-500">{current.accentColor}</span>
            </div>
          </div>
          <Input
            label="Session Timeout (minutes)"
            type="number"
            min={5}
            max={240}
            value={current.sessionTimeoutMins || 30}
            onChange={(e) => setForm({ ...current, sessionTimeoutMins: Number(e.target.value) })}
          />
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={current.dailyBackupEnabled}
            onChange={(e) => setForm({ ...current, dailyBackupEnabled: e.target.checked })}
            className="h-4 w-4 rounded border-surface-border text-navy-500"
          />
          Enable automatic daily backups
        </label>

        <div className="mt-6 flex justify-end">
          <Button onClick={handleSave} loading={saving}>
            <Save size={15} /> Save Settings
          </Button>
        </div>
      </div>

      <div className="rounded-card bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink-900">Backups</h2>
          <Button variant="secondary" onClick={handleBackupNow} loading={creatingBackup}>
            <DatabaseBackup size={15} /> Backup Now
          </Button>
        </div>

        <div className="mt-4 divide-y divide-surface-border">
          {backupsLoading && <Skeleton className="h-10 w-full" />}
          {!backupsLoading && backups?.length === 0 && (
            <p className="py-4 text-sm text-ink-500">No backups yet.</p>
          )}
          {backups?.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-ink-900">{b.fileName}</p>
                <p className="text-xs text-ink-500">
                  {new Date(b.createdAt).toLocaleString()} · {(b.sizeBytes / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={() => setRestoreTarget(b)}
                className="flex items-center gap-1 text-sm font-medium text-navy-500 hover:underline"
              >
                <RotateCcw size={14} /> Restore
              </button>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleRestore}
        title="Restore this backup?"
        confirmLabel="Restore"
        description="This will overwrite current data with the contents of this backup. This cannot be undone."
      />
    </div>
  );
}
