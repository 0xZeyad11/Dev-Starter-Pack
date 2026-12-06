import * as React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
}

const variantClasses: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'bg-zinc-800 text-zinc-200 border-zinc-700',
  secondary: 'bg-[#18181b] text-zinc-400 border-[#27272a]',
  success: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60',
  warning: 'bg-amber-950/60 text-amber-300 border-amber-800/60',
  danger: 'bg-red-950/60 text-red-300 border-red-800/60',
  info: 'bg-blue-950/60 text-blue-300 border-blue-800/60',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
