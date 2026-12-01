import { Moon, Sun } from 'lucide-react'
import type { Theme } from '../../types/theme'

interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
}

export const ThemeToggle = ({ theme, onToggle }: ThemeToggleProps) => {
  const nextTheme = theme === 'dark' ? 'claro' : 'oscuro'

  return (
    <button
      aria-label={`Cambiar a tema ${nextTheme}`}
      className="grid size-10 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-secondary)] transition hover:border-[var(--line-strong)] hover:text-[var(--text-primary)]"
      onClick={onToggle}
      type="button"
    >
      {theme === 'dark' ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
    </button>
  )
}
