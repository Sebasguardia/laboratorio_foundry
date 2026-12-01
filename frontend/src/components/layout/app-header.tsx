import { CircleHelp, Sparkles } from 'lucide-react'
import { ThemeToggle } from '../ui/theme-toggle'
import type { Theme } from '../../types/theme'

interface AppHeaderProps {
  theme: Theme
  onToggleTheme: () => void
}

export const AppHeader = ({ theme, onToggleTheme }: AppHeaderProps) => (
  <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-[var(--line-subtle)] px-5 sm:px-7">
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--violet)] text-white shadow-[0_8px_26px_var(--glow-nova)]">
        <Sparkles size={17} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold tracking-tight">MTA Intelligence</p>
          <span className="hidden rounded-md border border-[var(--line-subtle)] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.12em] text-[var(--text-muted)] sm:inline">LAB 14</span>
        </div>
        <p className="truncate text-xs text-[var(--text-muted)]">Foundry Agent Interface</p>
      </div>
    </div>

    <div className="flex items-center gap-2">
      <span className="hidden items-center gap-2 rounded-full border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs text-[var(--text-secondary)] md:flex">
        <span className="size-1.5 rounded-full bg-[var(--success)] shadow-[0_0_12px_var(--success)]" />
        Modo demostración
      </span>
      <div className="hidden size-10 place-items-center rounded-xl text-[var(--text-muted)] sm:grid" title="Ayuda disponible próximamente">
        <CircleHelp size={18} aria-hidden="true" />
      </div>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </div>
  </header>
)
