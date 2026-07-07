import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-navy-500 text-white hover:bg-navy-600 disabled:bg-navy-400/60',
  secondary: 'bg-white text-ink-700 border border-surface-border hover:bg-surface-card',
  ghost: 'text-ink-700 hover:bg-surface-card',
  danger: 'bg-white text-danger border border-danger/30 hover:bg-danger/5',
};

export function Button({
  children,
  variant = 'primary',
  className,
  loading = false,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-control px-4 py-2.5 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed',
        variants[variant],
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
