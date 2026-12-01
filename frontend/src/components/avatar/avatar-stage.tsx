import { MousePointer2, ScanFace } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { AgentProfile } from '../../types/agent'
import type { Theme } from '../../types/theme'
import { AvatarCanvas, type AvatarScene } from './avatar-canvas'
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

const scenes: Array<{ id: AvatarScene; label: string }> = [
  { id: 'studio', label: 'Estudio' },
  { id: 'cyber', label: 'Ciber' },
  { id: 'warm', label: 'Cálido' },
]

export const AvatarStage = ({ agent, theme, voiceExpression }: AvatarStageProps) => {
  const [expression, setExpression] = useState<AvatarExpression>('idle')
  const [scene, setScene] = useState<AvatarScene>('studio')
  const isNova = agent.id === 'nova'
  const accent = isNova ? 'var(--violet)' : 'var(--cyan)'
  const displayedExpression = voiceExpression ?? expression
  const reducedMotion = useReducedMotion()

  useEffect(() => setExpression('idle'), [agent.id])

  return (
    <section className="glass-panel relative isolate flex h-full flex-col overflow-hidden rounded-2xl bg-[var(--canvas)] sm:min-h-[500px] xl:min-h-0" data-avatar-stage>
      <div className="pointer-events-none absolute inset-0 z-10 hidden bg-[radial-gradient(circle_at_50%_43%,transparent_38%,var(--canvas)_110%)] sm:block" />
      <motion.div
        animate={{ opacity: 1, scale: 1 }}
        className="order-2 h-[290px] w-full shrink-0 sm:order-none sm:absolute sm:inset-0 sm:h-auto"
        initial={reducedMotion ? false : { opacity: 0, scale: 0.985 }}
        transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <AvatarCanvas agent={agent} expression={displayedExpression} scene={scene} theme={theme} />
      </motion.div>

      <div className="pointer-events-none relative z-20 flex w-full flex-1 flex-col justify-between gap-2 p-3 sm:p-7" data-avatar-hud>
        <div className="flex items-start justify-between gap-3">
          <div className="rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3 py-2 backdrop-blur-md sm:rounded-2xl sm:px-3.5 sm:py-3">
            <p className="text-[9px] font-bold tracking-[0.18em] text-[var(--text-muted)] sm:text-[10px]">AVATAR ACTIVO</p>
            <h1 className="mt-0.5 text-sm font-semibold tracking-tight sm:mt-1 sm:text-lg">{agent.name} <span className="font-normal text-[var(--text-secondary)]">/ {agent.role}</span></h1>
          </div>
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--line-subtle)] bg-[var(--surface-float)] p-1 text-[11px] backdrop-blur-md">
            {scenes.map((item) => (
              <button
                aria-pressed={scene === item.id}
                className={`rounded-full px-2.5 py-1 font-medium transition ${scene === item.id ? 'bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-[var(--shadow-soft)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'}`}
                key={item.id}
                onClick={() => setScene(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
          <div className="rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-float)] p-1.5 backdrop-blur-md sm:rounded-2xl sm:p-2">
            <div className="flex items-center gap-1.5 px-2 pb-1.5 pt-0.5 text-[9px] font-bold tracking-[0.14em] text-[var(--text-muted)] sm:gap-2 sm:pb-2 sm:pt-1 sm:text-[10px]"><ScanFace size={12} aria-hidden="true" />EXPRESIÓN</div>
            <div className="flex gap-1">
              {expressions.map((item) => (
                <button
                  aria-pressed={displayedExpression === item.id}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs ${displayedExpression === item.id ? 'bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-[var(--shadow-soft)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-secondary)]'}`}
                  key={item.id}
                  onClick={() => setExpression(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3.5 py-3 text-xs text-[var(--text-secondary)] backdrop-blur-md sm:flex"><MousePointer2 size={15} style={{ color: accent }} aria-hidden="true" />Mueve el cursor para orientar la mirada · clic para saludar</div>
        </div>
      </div>
    </section>
  )
}
