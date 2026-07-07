import { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
  Wand2,
  Trash2,
  Save,
  Mail,
  ClipboardCopy,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Skeleton } from '../components/ui/Skeleton';

export function StudentProfilePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(searchParams.get('edit') === '1');
  const [showPassword, setShowPassword] = useState(false);
  const [revealedPassword, setRevealedPassword] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const canDelete = user?.role === 'ADMIN' || user?.canDelete;

  const { data, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: async () => (await api.get(`/api/students/${id}`)).data.data,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    values: data
      ? {
          firstName: data.firstName,
          surname: data.surname,
          email: data.email,
          phone: data.phone || '',
          dob: data.dob ? data.dob.slice(0, 10) : '',
          address: data.address || '',
          notes: data.notes || '',
          password: '',
        }
      : undefined,
  });

  const revealPassword = async () => {
    if (revealedPassword !== null) {
      setShowPassword((v) => !v);
      return;
    }
    try {
      const { data: res } = await api.get(`/api/students/${id}/credential`);
      setRevealedPassword(res.password || '');
      setShowPassword(true);
    } catch {
      toast.error('Could not retrieve the stored credential.');
    }
  };

  const copyPassword = async () => {
    let value = revealedPassword;
    if (value === null) {
      try {
        const { data: res } = await api.get(`/api/students/${id}/credential`);
        value = res.password || '';
        setRevealedPassword(value);
      } catch {
        return toast.error('Could not retrieve the stored credential.');
      }
    }
    if (!value) return toast.error('No password set for this student.');
    await navigator.clipboard.writeText(value);
    toast.success('Password copied.');
  };

  const generatePassword = async () => {
    const { data: res } = await api.get('/api/students/generate-credential');
    setValue('password', res.password, { shouldDirty: true });
    setRevealedPassword(res.password);
    setShowPassword(true);
    toast.success('New password generated — remember to Save.');
  };

  const copyEmail = async () => {
    await navigator.clipboard.writeText(data.email);
    toast.success('Email copied.');
  };

  const copyRecord = async () => {
    const record = `${data.firstName} ${data.surname}
Email: ${data.email}
Phone: ${data.phone || '—'}
DOB: ${data.dob ? data.dob.slice(0, 10) : '—'}
Address: ${data.address || '—'}
Notes: ${data.notes || '—'}`;
    await navigator.clipboard.writeText(record);
    toast.success('Record copied to clipboard.');
  };

  const saveMutation = useMutation({
    mutationFn: async (values) => {
      const payload = { ...values };
      if (!payload.password) delete payload.password;
      return (await api.put(`/api/students/${id}`, payload)).data.data;
    },
    onSuccess: () => {
      toast.success('Changes saved.');
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setEditing(false);
      setRevealedPassword(null);
      setShowPassword(false);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Could not save changes.'),
  });

  const handleDelete = async () => {
    try {
      await api.delete(`/api/students/${id}`);
      toast.success('Student deleted.');
      navigate('/students');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete student.');
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-16">
      <button
        onClick={() => navigate('/students')}
        className="mb-4 flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft size={15} /> Back to Students
      </button>

      <div className="rounded-card bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-semibold text-ink-900">
              {data.firstName} {data.surname}
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Added {new Date(data.createdAt).toLocaleDateString()} · Updated{' '}
              {new Date(data.updatedAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={copyRecord}>
              <ClipboardCopy size={15} /> Copy Record
            </Button>
            {!editing && (
              <Button onClick={() => setEditing(true)}>Edit</Button>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Input label="First Name" disabled={!editing} error={errors.firstName?.message} {...register('firstName', { required: 'Required' })} />
          <Input label="Surname" disabled={!editing} error={errors.surname?.message} {...register('surname', { required: 'Required' })} />

          <div className="relative">
            <Input label="Email" type="email" disabled={!editing} {...register('email', { required: 'Required' })} />
            <button
              type="button"
              onClick={copyEmail}
              className="absolute right-2 top-[34px] rounded p-1 text-ink-400 hover:text-navy-500"
              title="Copy email"
            >
              <Mail size={15} />
            </button>
          </div>

          <Input label="Phone" disabled={!editing} {...register('phone')} />
          <Input label="Date of Birth" type="date" disabled={!editing} {...register('dob')} />

          <div className="relative sm:col-span-2">
            {editing ? (
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder={data.hasCredential ? 'Leave blank to keep current credential' : 'Set a new credential'}
                {...register('password')}
              />
            ) : (
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                disabled
                readOnly
                value={showPassword ? revealedPassword ?? '' : '••••••••••••'}
                placeholder={data.hasCredential ? '' : 'No credential stored'}
              />
            )}
            <div className="absolute right-2 top-[34px] flex gap-1">
              <button
                type="button"
                onClick={revealPassword}
                className="rounded p-1 text-ink-400 hover:text-ink-700"
                title="Show/hide stored password"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button
                type="button"
                onClick={copyPassword}
                className="rounded p-1 text-ink-400 hover:text-navy-500"
                title="Copy password"
              >
                <Copy size={15} />
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={generatePassword}
                  className="rounded p-1 text-ink-400 hover:text-navy-500"
                  title="Generate new password"
                >
                  <Wand2 size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <Input label="Address" disabled={!editing} {...register('address')} />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ink-700">Notes</label>
            <textarea
              rows={4}
              disabled={!editing}
              className="w-full rounded-control border border-surface-border bg-white px-3.5 py-2.5 text-sm disabled:bg-surface-card disabled:text-ink-500 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/30"
              {...register('notes')}
            />
          </div>

          {editing && (
            <div className="sm:col-span-2 mt-2 flex justify-between">
              {canDelete ? (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 size={15} /> Delete
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    reset();
                    setEditing(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                  <Save size={15} /> Save
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete student?"
        description={`This will permanently remove ${data.firstName} ${data.surname}'s record. This cannot be undone.`}
      />
    </div>
  );
}
