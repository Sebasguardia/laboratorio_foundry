import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'quiet'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonVariant
}

const stylesByVariant: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-[var(--violet)] text-white shadow-[0_10px_30px_var(--glow-nova)] hover:bg-[var(--violet-bright)]',
  secondary: 'border-[var(--line-strong)] bg-[var(--surface-soft)] text-[var(--text-primary)] hover:bg-[var(--surface-raised)]',
  quiet: 'border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)]',
}

export const Button = ({ children, className = '', variant = 'secondary', ...props }: ButtonProps) => (
  <button
    className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${stylesByVariant[variant]} ${className}`}
    {...props}
  >
    {children}
  </button>
)
