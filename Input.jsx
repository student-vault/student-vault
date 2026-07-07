import clsx from 'clsx';
import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, error, className, id, ...props },
  ref
) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-700">
          {label}
        </label>
      )}
      <input
        id={id}
        ref={ref}
        className={clsx(
          'w-full rounded-control border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition-shadow',
          'focus:outline-none focus:ring-2 focus:ring-navy-500/30 focus:border-navy-500',
          error ? 'border-danger' : 'border-surface-border',
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
});
