import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TableSkeleton } from '../components/ui/Skeleton';

function CreateUserModal({ open, onClose, onCreated }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { role: 'STAFF', canDelete: false } });

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/api/users', values);
      toast.success('User created.');
      onCreated?.(data.data);
      close();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create user.');
    }
  };

  return (
    <Modal open={open} onClose={close} title="Add User">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input label="Full Name" error={errors.fullName?.message} {...register('fullName', { required: 'Required' })} />
        <Input label="Username" error={errors.username?.message} {...register('username', { required: 'Required' })} />
        <Input
          label="Password"
          type="password"
          error={errors.password?.message}
          {...register('password', {
            required: 'Required',
            minLength: { value: 10, message: 'At least 10 characters' },
          })}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink-700">Role</label>
          <select
            className="rounded-control border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/30"
            {...register('role')}
          >
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" className="h-4 w-4 rounded border-surface-border text-navy-500" {...register('canDelete')} />
          Allow this staff member to delete student records
        </label>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Create User
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/api/users')).data.data,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const updateUser = async (id, patch) => {
    try {
      await api.put(`/api/users/${id}`, patch);
      invalidate();
      toast.success('User updated.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update user.');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/users/${deleteTarget.id}`);
      toast.success('User deleted.');
      setDeleteTarget(null);
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete user.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl pb-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Users</h1>
          <p className="mt-1 text-sm text-ink-500">Manage staff and administrator accounts.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Add User
        </Button>
      </div>

      <div className="mt-6 overflow-hidden rounded-card bg-white shadow-card">
        {isLoading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-card">
              <tr>
                {['Name', 'Username', 'Role', 'Can Delete', 'Active', ''].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-ink-900">{u.fullName}</td>
                  <td className="px-4 py-3 text-ink-700">{u.username}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      disabled={u.id === currentUser.id}
                      className="rounded-control border border-surface-border bg-white px-2 py-1 text-sm disabled:opacity-50"
                    >
                      <option value="STAFF">Staff</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={u.canDelete}
                      onChange={(e) => updateUser(u.id, { canDelete: e.target.checked })}
                      className="h-4 w-4 rounded border-surface-border text-navy-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={u.isActive}
                      onChange={(e) => updateUser(u.id, { isActive: e.target.checked })}
                      disabled={u.id === currentUser.id}
                      className="h-4 w-4 rounded border-surface-border text-navy-500 disabled:opacity-50"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUser.id && (
                      <button
                        onClick={() => setDeleteTarget(u)}
                        className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={invalidate} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete user?"
        description={`This will permanently remove ${deleteTarget?.fullName}'s account.`}
      />
    </div>
  );
}
