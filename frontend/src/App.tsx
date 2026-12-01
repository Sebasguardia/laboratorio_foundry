import gsap from 'gsap'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { ChatPanel } from './components/chat/chat-panel'
import { AmbientField } from './components/animations/ambient-field'
import { AgentRail } from './components/layout/agent-rail'
import { AppHeader } from './components/layout/app-header'
import type { AvatarExpression } from './components/avatar/robot-avatar'
import { agents } from './data/agents'
import { useTheme } from './hooks/use-theme'
import type { AgentId } from './types/agent'

const AvatarStage = lazy(() => import('./components/avatar/avatar-stage').then((module) => ({ default: module.AvatarStage })))

function App() {
  const { theme, toggleTheme } = useTheme()
  const [activeAgentId, setActiveAgentId] = useState<AgentId>('nova')
  const [voiceExpression, setVoiceExpression] = useState<AvatarExpression | null>(null)
  const shell = useRef<HTMLElement>(null)
  const activeAgent = agents[activeAgentId]

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !shell.current) return
    const context = gsap.context(() => {
      gsap.fromTo('[data-entrance]', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, duration: 0.72, ease: 'power3.out', stagger: 0.1, y: 0 })
    }, shell)
    return () => context.revert()
  }, [])

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--canvas)] p-3 text-[var(--text-primary)] sm:p-5 xl:h-screen xl:min-h-0">
      <AmbientField accent={activeAgent.accent} />
      <a className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-[var(--surface-base)] px-4 py-2 text-sm text-[var(--text-primary)] shadow-[var(--shadow-float)] focus:not-sr-only" href="#conversation">Saltar a la conversación</a>
      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1600px] flex-col overflow-hidden rounded-[1.75rem] border border-[var(--line-subtle)] bg-[var(--surface-base)] shadow-[var(--shadow-float)] sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[2rem] xl:h-[calc(100vh-2.5rem)] xl:min-h-0" ref={shell}>
        <div className="shrink-0" data-entrance><AppHeader theme={theme} onToggleTheme={toggleTheme} /></div>
        <div className="grid min-h-0 flex-1 xl:grid-cols-[248px_minmax(0,1fr)_500px] xl:overflow-hidden">
          <div className="min-h-0 xl:overflow-hidden" data-entrance><AgentRail activeAgentId={activeAgentId} onSelectAgent={setActiveAgentId} /></div>
          <div className="min-h-0 xl:overflow-hidden" data-entrance><Suspense fallback={<div aria-label="Cargando escenario 3D" className="grid min-h-[500px] place-items-center bg-[var(--canvas)] text-sm text-[var(--text-muted)] xl:h-full xl:min-h-0">Preparando escenario 3D…</div>}><AvatarStage agent={activeAgent} theme={theme} voiceExpression={voiceExpression} /></Suspense></div>
          <div className="min-h-0 xl:overflow-hidden" data-entrance><ChatPanel agent={activeAgent} onAvatarExpressionChange={setVoiceExpression} /></div>
        </div>
      </section>
    </main>
  )
}

export default App
