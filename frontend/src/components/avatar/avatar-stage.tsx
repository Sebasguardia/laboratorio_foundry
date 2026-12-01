import { MousePointer2, ScanFace } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { AgentProfile } from '../../types/agent'
import type { Theme } from '../../types/theme'
import { AvatarCanvas } from './avatar-canvas'
import type { AvatarExpression } from './robot-avatar'

interface AvatarStageProps {
  agent: AgentProfile
  theme: Theme
  voiceExpression: AvatarExpression | null
}

const expressions: Array<{ id: AvatarExpression; label: string }> = [
  { id: 'idle', label: 'Sereno' },
  { id: 'thinking', label: 'Analizando' },
  { id: 'speaking', label: 'Hablando' },
]

export const AvatarStage = ({ agent, theme, voiceExpression }: AvatarStageProps) => {
  const [expression, setExpression] = useState<AvatarExpression>('idle')
  const isNova = agent.id === 'nova'
  const accent = isNova ? 'var(--violet)' : 'var(--cyan)'
  const displayedExpression = voiceExpression ?? expression
  const reducedMotion = useReducedMotion()

  useEffect(() => setExpression('idle'), [agent.id])

  return (
    <section className="relative isolate flex h-full min-h-[500px] overflow-hidden border-b border-[var(--line-subtle)] bg-[var(--canvas)] xl:min-h-0 xl:border-b-0">
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_43%,transparent_38%,var(--canvas)_110%)]" />
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0"
          exit={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.035 }}
          initial={reducedMotion ? false : { opacity: 0, scale: 0.965 }}
          key={agent.id}
          transition={{ duration: reducedMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          <AvatarCanvas agent={agent} expression={displayedExpression} theme={theme} />
        </motion.div>
      </AnimatePresence>

      <div className="pointer-events-none relative z-20 flex w-full flex-col justify-between p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3.5 py-3 backdrop-blur-md">
            <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">AVATAR ACTIVO</p>
            <h1 className="mt-1 text-lg font-semibold tracking-tight">{agent.name} <span className="font-normal text-[var(--text-secondary)]">/ {agent.role}</span></h1>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3 py-1.5 text-xs text-[var(--text-secondary)] backdrop-blur-md sm:flex">
            <span className="size-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 14px ${accent}` }} />
            Seguimiento activo
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-4">
          <div className="rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] p-2 backdrop-blur-md">
            <div className="flex items-center gap-2 px-2 pb-2 pt-1 text-[10px] font-bold tracking-[0.14em] text-[var(--text-muted)]"><ScanFace size={13} aria-hidden="true" />EXPRESIÓN</div>
            <div className="flex gap-1">
              {expressions.map((item) => (
                <button
                  aria-pressed={displayedExpression === item.id}
                  className={`rounded-xl px-3 py-2 text-xs font-medium transition ${displayedExpression === item.id ? 'bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-[var(--shadow-soft)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-secondary)]'}`}
                  key={item.id}
                  onClick={() => setExpression(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3.5 py-3 text-xs text-[var(--text-secondary)] backdrop-blur-md sm:flex"><MousePointer2 size={15} style={{ color: accent }} aria-hidden="true" />Mueve el cursor para orientar la mirada</div>
        </div>
      </div>
    </section>
  )
}
