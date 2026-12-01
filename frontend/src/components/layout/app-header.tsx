import { CircleHelp, Sparkles } from 'lucide-react'
import { ThemeToggle } from '../ui/theme-toggle'
import type { Theme } from '../../types/theme'

interface AppHeaderProps {
  theme: Theme
  onToggleTheme: () => void
}

export const AppHeader = ({ theme, onToggleTheme }: AppHeaderProps) => (
  <header className="relative m-3 flex h-[72px] shrink-0 items-center justify-between overflow-hidden rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-5 shadow-[var(--shadow-soft)] backdrop-blur-xl sm:m-4 sm:px-7 xl:m-5">
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,var(--violet),var(--cyan),transparent)] opacity-70" />
    <div className="relative flex min-w-0 items-center gap-3.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--violet),var(--cyan))] text-white shadow-[0_10px_28px_var(--glow-nova)]">
        <Sparkles size={18} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-bold tracking-tight">MTA Intelligence</p>
          <span className="hidden rounded-md border border-[var(--line-strong)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.12em] text-[var(--cyan)] sm:inline">LAB 14</span>
        </div>
        <p className="truncate text-[11px] font-medium tracking-[0.08em] text-[var(--text-muted)]">Foundry Agent Interface</p>
      </div>
    </div>

    <div className="relative flex items-center gap-2">
      <span className="hidden items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] md:flex">
        <span className="size-1.5 rounded-full bg-[var(--success)] shadow-[0_0_12px_var(--success)]" />
        Modo demostración
      </span>
      <div className="hidden size-10 place-items-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--surface-soft)] sm:grid" title="Ayuda disponible próximamente">
        <CircleHelp size={18} aria-hidden="true" />
      </div>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </div>
  </header>
)
