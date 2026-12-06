import * as React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex min-h-[44px] sm:min-h-0 sm:h-9 w-full rounded border border-cc-border-control bg-cc-well px-3 py-1.5 text-xs text-cc-heading placeholder:text-cc-muted focus:border-cc-accent disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
