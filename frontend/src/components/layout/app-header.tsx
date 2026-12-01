import { CircleHelp, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { checkBackendHealth } from '../../services/agent-client'
import { ThemeToggle } from '../ui/theme-toggle'
import type { Theme } from '../../types/theme'

interface AppHeaderProps {
  theme: Theme
  onToggleTheme: () => void
}

export const AppHeader = ({ theme, onToggleTheme }: AppHeaderProps) => {
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  const [isHelpOpen, setIsHelpOpen] = useState(false)

  useEffect(() => {
    let active = true
    const verify = async () => {
      const ok = await checkBackendHealth()
      if (active) setBackendStatus(ok ? 'online' : 'offline')
    }
    void verify()
    const timer = window.setInterval(() => void verify(), 30_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const statusLabel = backendStatus === 'online' ? 'Backend en línea' : backendStatus === 'offline' ? 'Sin conexión' : 'Conectando…'
  const statusColor = backendStatus === 'online' ? 'var(--success)' : backendStatus === 'offline' ? '#ef4444' : '#f59e0b'

  return (
    <>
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
            <span className="size-1.5 rounded-full" style={{ background: statusColor, boxShadow: `0 0 12px ${statusColor}` }} />
            {statusLabel}
          </span>
          <button
            aria-label="Abrir guía rápida"
            className="grid size-10 place-items-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)]"
            onClick={() => setIsHelpOpen(true)}
            title="Guía rápida y ayuda"
            type="button"
          >
            <CircleHelp size={18} aria-hidden="true" />
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>
      {isHelpOpen && typeof document !== 'undefined' && createPortal(
        <div
          aria-label="Guía rápida de MTA Intelligence"
          aria-modal="true"
          className="fixed inset-0 z-[120] grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setIsHelpOpen(false)}
          role="dialog"
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--line-strong)] bg-[var(--surface-base)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-float)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">GUÍA RÁPIDA</p>
                <h2 className="mt-1 text-lg font-bold tracking-tight">MTA Intelligence</h2>
              </div>
              <button
                aria-label="Cerrar ayuda"
                className="grid size-8 place-items-center rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                onClick={() => setIsHelpOpen(false)}
                type="button"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
              <div className="rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">NOVA · Recursos Humanos</p>
                <p className="mt-1 text-xs leading-5">Consultas sobre asistencia, permisos, vacaciones, cultura e incorporación.</p>
              </div>
              <div className="rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">MIA · Apoyo Académico</p>
                <p className="mt-1 text-xs leading-5">Información sobre los 5 proyectos documentados y el registro simulado de 500 tareas y practicantes.</p>
              </div>
              <div className="rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] p-3 text-xs leading-5">
                <p className="font-semibold text-[var(--text-primary)]">Atajos y funciones</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li><kbd className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 text-[11px]">Enter</kbd> para enviar · <kbd className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 text-[11px]">Shift + Enter</kbd> para nueva línea.</li>
                  <li>Usa el micrófono para abrir el modo de voz a pantalla completa.</li>
                  <li>Puedes copiar, escuchar o exportar cualquier conversación en Markdown.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
