import * as React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
}

const variantClasses: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'bg-cc-elevated text-cc-heading border-cc-border-strong',
  secondary: 'bg-cc-well text-cc-secondary border-cc-border-strong',
  success: 'bg-cc-tint-pass text-cc-pass border-cc-pass/45',
  warning: 'bg-cc-tint-warn text-cc-warn border-cc-warn/45',
  danger: 'bg-cc-tint-danger text-cc-danger border-cc-danger/45',
  info: 'bg-cc-tint-info text-cc-accent border-cc-accent/45',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium leading-tight tracking-tight',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
