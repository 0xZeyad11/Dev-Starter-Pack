import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  default: 'bg-blue-600 text-white hover:bg-blue-500 border border-blue-500/40',
  secondary: 'bg-[#18181b] text-zinc-100 hover:bg-zinc-800 border border-[#27272a]',
  outline: 'bg-transparent text-zinc-200 hover:bg-zinc-900 border border-[#27272a]',
  ghost: 'bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent',
  destructive: 'bg-red-950/70 text-red-200 hover:bg-red-900/70 border border-red-800/60',
  success: 'bg-emerald-600 text-white hover:bg-emerald-500 border border-emerald-500/40',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  default: 'h-8 px-3 py-1.5 text-xs',
  sm: 'h-7 px-2.5 text-xs',
  lg: 'h-9 px-4 text-sm',
  icon: 'h-8 w-8 p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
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
