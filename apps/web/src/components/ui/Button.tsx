import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant
    size?: ButtonSize
    isLoading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
    primary:
        'border border-transparent bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800',
    secondary:
        'border border-transparent bg-slate-100 text-slate-900 hover:bg-slate-200 active:bg-slate-300',
    outline:
        'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100',
    ghost:
        'border border-transparent bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200',
    danger:
        'border border-transparent bg-red-600 text-white hover:bg-red-700 active:bg-red-800',
}

const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-10 px-3 text-sm',
    md: 'min-h-11 px-4 text-sm',
    lg: 'min-h-12 px-5 text-base',
}

export function Button({
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled,
    type = 'button',
    className = '',
    children,
    ...buttonProps
}: ButtonProps) {
    const classes = [
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium shadow-sm transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        'motion-reduce:transition-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <button
            {...buttonProps}
            type={type}
            disabled={disabled || isLoading}
            aria-busy={isLoading || undefined}
            className={classes}
        >
            {isLoading && (
                <span
                    aria-hidden="true"
                    className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
                />
            )}
            {children}
        </button>
    )
}

export default Button