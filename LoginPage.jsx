import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { rememberMe: false } });

  if (!loading && user) {
    return <Navigate to={location.state?.from || '/'} replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.error || 'Unable to log in. Please try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4">
      <div className="w-full max-w-sm rounded-card bg-white p-8 shadow-card">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-card bg-navy-500 text-white">
            <ShieldCheck size={24} />
          </div>
          <div className="text-center">
            <h1 className="font-display text-lg font-semibold text-ink-900">StudentVault</h1>
            <p className="text-sm text-ink-500">Sign in to access student records</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            id="username"
            label="Username"
            autoComplete="username"
            placeholder="e.g. admin"
            error={errors.username?.message}
            {...register('username', { required: 'Username is required' })}
          />

          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              autoComplete="current-password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password', { required: 'Password is required' })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-[38px] text-ink-400 hover:text-ink-700"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-border text-navy-500 focus:ring-navy-500/30"
              {...register('rememberMe')}
            />
            Remember me
          </label>

          {serverError && (
            <div className="rounded-control bg-danger/5 px-3 py-2 text-sm text-danger">
              {serverError}
            </div>
          )}

          <Button type="submit" loading={isSubmitting} className="mt-2 w-full">
            Log in
          </Button>
        </form>
      </div>
    </div>
  );
}
