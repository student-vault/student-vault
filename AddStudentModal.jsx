import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Wand2, Copy, Eye, EyeOff } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';

export function AddStudentModal({ open, onClose, onCreated }) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm();

  const close = () => {
    reset();
    onClose();
  };

  const generatePassword = async () => {
    try {
      const { data } = await api.get('/api/students/generate-credential');
      setValue('password', data.password);
      setShowPassword(true);
    } catch {
      toast.error('Could not generate a password.');
    }
  };

  const copyPassword = async () => {
    const value = getValues('password');
    if (!value) return toast.error('Nothing to copy yet.');
    await navigator.clipboard.writeText(value);
    toast.success('Password copied.');
  };

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/api/students', values);
      toast.success('Student added.');
      onCreated?.(data.data);
      close();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not add student.');
    }
  };

  return (
    <Modal open={open} onClose={close} title="Add Student" width="max-w-2xl">
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="First Name"
          error={errors.firstName?.message}
          {...register('firstName', { required: 'Required' })}
        />
        <Input
          label="Surname"
          error={errors.surname?.message}
          {...register('surname', { required: 'Required' })}
        />
        <Input
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register('email', {
            required: 'Required',
            pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
          })}
        />
        <Input
          label="Phone"
          error={errors.phone?.message}
          {...register('phone', {
            pattern: { value: /^[0-9+()\-.\s]{7,20}$/, message: 'Enter a valid phone number' },
          })}
        />
        <Input
          label="Date of Birth"
          type="date"
          error={errors.dob?.message}
          {...register('dob', {
            validate: (v) => !v || new Date(v) < new Date() || 'Date must be in the past',
          })}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Optional — portal/account credential"
            {...register('password')}
          />
          <div className="absolute right-2 top-[34px] flex gap-1">
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="rounded p-1 text-ink-400 hover:text-ink-700"
              title="Show/hide"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              type="button"
              onClick={generatePassword}
              className="rounded p-1 text-ink-400 hover:text-navy-500"
              title="Generate password"
            >
              <Wand2 size={15} />
            </button>
            <button
              type="button"
              onClick={copyPassword}
              className="rounded p-1 text-ink-400 hover:text-navy-500"
              title="Copy password"
            >
              <Copy size={15} />
            </button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <Input label="Address" {...register('address')} />
        </div>
        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink-700">Notes</label>
          <textarea
            rows={3}
            className="w-full rounded-control border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/30"
            {...register('notes')}
          />
        </div>

        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Save Student
          </Button>
        </div>
      </form>
    </Modal>
  );
}
