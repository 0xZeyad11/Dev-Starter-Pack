import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  default:
    'bg-cc-accent text-cc-accent-ink hover:bg-cc-accent-hover active:bg-cc-accent-active border border-cc-accent font-semibold shadow-sm',
  secondary:
    'bg-cc-elevated text-cc-heading hover:bg-cc-border active:bg-cc-surface border border-cc-border-control',
  outline:
    'bg-transparent text-cc-primary hover:bg-cc-elevated hover:text-cc-heading active:bg-cc-surface border border-cc-border-control',
  ghost:
    'bg-transparent text-cc-primary hover:bg-cc-elevated hover:text-cc-heading active:bg-cc-surface border border-transparent',
  destructive:
    'bg-cc-tint-danger text-cc-danger hover:bg-cc-tint-danger-hover active:bg-cc-tint-danger border border-cc-danger/60',
  success:
    'bg-cc-pass text-cc-accent-ink hover:bg-cc-pass-hover active:bg-cc-pass-active border border-cc-pass font-semibold',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  default: 'min-h-[44px] sm:min-h-0 sm:h-9 px-3.5 py-2 sm:py-1.5 text-xs',
  sm: 'min-h-[44px] sm:min-h-0 sm:h-8 px-3 py-1.5 sm:py-1 text-xs',
  lg: 'min-h-[44px] px-4 py-2 text-sm',
  icon: 'h-11 w-11 sm:h-8 sm:w-8 p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all duration-150 hover:-translate-y-px hover:shadow-sm disabled:pointer-events-none disabled:transform-none disabled:opacity-50',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
