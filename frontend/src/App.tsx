import gsap from 'gsap'
import { GripVertical } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ChatPanel } from './components/chat/chat-panel'
import { AmbientField } from './components/animations/ambient-field'
import { AgentRail } from './components/layout/agent-rail'
import { AppHeader } from './components/layout/app-header'
import type { AvatarExpression } from './components/avatar/robot-avatar'
import { agents } from './data/agents'
import { useTheme } from './hooks/use-theme'
import { createChatSession, getChatTitle, loadActiveChatId, loadChatSessions, saveActiveChatId, saveChatSessions } from './services/local-chat-storage'
import type { AgentId } from './types/agent'
import type { ChatMessage, ChatSession } from './types/chat'

const AvatarStage = lazy(() => import('./components/avatar/avatar-stage').then((module) => ({ default: module.AvatarStage })))

const PANEL_SIZES_KEY = 'mta-intelligence-panel-sizes-v1'
const MIN_RAIL_WIDTH = 220
const MIN_CHAT_WIDTH = 360
const MIN_AVATAR_WIDTH = 460
const HANDLE_SPACE = 28

interface PanelSizes {
  rail: number
  chat: number
}

const initialPanelSizes = (): PanelSizes => {
  try {
    const saved = window.localStorage.getItem(PANEL_SIZES_KEY)
    if (saved) {
      const sizes = JSON.parse(saved) as PanelSizes
      if (Number.isFinite(sizes.rail) && Number.isFinite(sizes.chat)) return sizes
    }
  } catch {
    // El layout sigue funcionando aunque el navegador bloquee LocalStorage.
  }
  return { rail: 250, chat: 440 }
}

function App() {
  const { theme, toggleTheme } = useTheme()
  const [activeAgentId, setActiveAgentId] = useState<AgentId>('nova')
  const [voiceExpression, setVoiceExpression] = useState<AvatarExpression | null>(null)
  const shell = useRef<HTMLElement>(null)
  const [panelSizes, setPanelSizes] = useState<PanelSizes>(initialPanelSizes)
  const activeAgent = agents[activeAgentId]
  const [chatSessions, setChatSessions] = useState<Record<AgentId, ChatSession[]>>(() => ({
    nova: loadChatSessions('nova', { id: 'nova-greeting', role: 'assistant', content: agents.nova.greeting }),
    mia: loadChatSessions('mia', { id: 'mia-greeting', role: 'assistant', content: agents.mia.greeting }),
  }))
  const [activeChatIds, setActiveChatIds] = useState<Record<AgentId, string>>(() => ({
    nova: loadActiveChatId('nova', chatSessions.nova) ?? chatSessions.nova[0]!.id,
    mia: loadActiveChatId('mia', chatSessions.mia) ?? chatSessions.mia[0]!.id,
  }))
  const activeSessions = chatSessions[activeAgentId]
  const activeChatId = activeChatIds[activeAgentId]
  const activeChat = activeSessions.find((session) => session.id === activeChatId) ?? activeSessions[0]!

  const updateAgentSessions = (agentId: AgentId, update: (sessions: ChatSession[]) => ChatSession[]) => {
    setChatSessions((current) => {
      const nextSessions = update(current[agentId]).sort((first, second) => second.updatedAt - first.updatedAt)
      saveChatSessions(agentId, nextSessions)
      return { ...current, [agentId]: nextSessions }
    })
  }

  const selectChat = (chatId: string) => {
    setActiveChatIds((current) => ({ ...current, [activeAgentId]: chatId }))
    saveActiveChatId(activeAgentId, chatId)
  }

  const createChat = () => {
    const session = createChatSession({ id: `greeting-${Date.now()}`, role: 'assistant', content: activeAgent.greeting })
    updateAgentSessions(activeAgentId, (sessions) => [session, ...sessions])
    selectChat(session.id)
  }

  const renameChat = (chatId: string, title: string) => {
    const cleaned = title.trim()
    if (!cleaned) return
    updateAgentSessions(activeAgentId, (sessions) =>
      sessions.map((session) => (session.id === chatId ? { ...session, title: cleaned } : session)),
    )
  }

  const deleteChat = (chatId: string) => {
    const remaining = activeSessions.filter((session) => session.id !== chatId)
    if (remaining.length === 0) {
      const fresh = createChatSession({ id: `greeting-${Date.now()}`, role: 'assistant', content: activeAgent.greeting })
      updateAgentSessions(activeAgentId, () => [fresh])
      selectChat(fresh.id)
      return
    }
    updateAgentSessions(activeAgentId, () => remaining)
    if (activeChatId === chatId) selectChat(remaining[0]!.id)
  }

  const updateMessages = (messages: ChatMessage[]) => {
    const now = Date.now()
    updateAgentSessions(activeAgentId, (sessions) => sessions.map((session) => session.id === activeChat.id
      ? { ...session, messages, title: getChatTitle(messages, session.title), updatedAt: now }
      : session))
  }

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !shell.current) return
    const context = gsap.context(() => {
      gsap.fromTo('[data-entrance]', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, duration: 0.72, ease: 'power3.out', stagger: 0.1, y: 0 })
    }, shell)
    return () => context.revert()
  }, [])

  useEffect(() => {
    window.localStorage.setItem(PANEL_SIZES_KEY, JSON.stringify(panelSizes))
  }, [panelSizes])

  const beginResize = (panel: keyof PanelSizes, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (window.innerWidth < 1280) return
    event.preventDefault()
    const layout = event.currentTarget.closest<HTMLElement>('.resizable-layout')
    const contentWidth = (layout?.getBoundingClientRect().width ?? window.innerWidth) - 40 - HANDLE_SPACE
    const initialX = event.clientX
    const initialSizes = panelSizes
    event.currentTarget.setPointerCapture(event.pointerId)

    const updateSize = (clientX: number) => {
      const delta = clientX - initialX
      if (panel === 'rail') {
        const max = Math.max(MIN_RAIL_WIDTH, contentWidth - initialSizes.chat - MIN_AVATAR_WIDTH)
        setPanelSizes((current) => ({ ...current, rail: Math.min(max, Math.max(MIN_RAIL_WIDTH, initialSizes.rail + delta)) }))
      } else {
        const max = Math.max(MIN_CHAT_WIDTH, contentWidth - initialSizes.rail - MIN_AVATAR_WIDTH)
        setPanelSizes((current) => ({ ...current, chat: Math.min(max, Math.max(MIN_CHAT_WIDTH, initialSizes.chat - delta)) }))
      }
    }

    const onMove = (moveEvent: PointerEvent) => updateSize(moveEvent.clientX)
    const onEnd = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd, { once: true })
  }

  const resizeWithKeyboard = (panel: keyof PanelSizes, direction: number) => {
    const amount = 24 * direction
    const layout = document.querySelector<HTMLElement>('.resizable-layout')
    const contentWidth = (layout?.getBoundingClientRect().width ?? window.innerWidth) - 40 - HANDLE_SPACE
    setPanelSizes((current) => {
      const minimum = panel === 'rail' ? MIN_RAIL_WIDTH : MIN_CHAT_WIDTH
      const otherWidth = panel === 'rail' ? current.chat : current.rail
      const maximum = Math.max(minimum, contentWidth - otherWidth - MIN_AVATAR_WIDTH)
      return { ...current, [panel]: Math.min(maximum, Math.max(minimum, current[panel] + amount)) }
    })
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[var(--canvas)] text-[var(--text-primary)] xl:h-screen xl:min-h-0 xl:overflow-hidden">
      <div aria-hidden="true" className="react-bits-backdrop">
        <span className="react-bits-beam react-bits-beam-a" />
        <span className="react-bits-beam react-bits-beam-b" />
        <span className="react-bits-orb react-bits-orb-a" />
        <span className="react-bits-orb react-bits-orb-b" />
      </div>
      <AmbientField accent={activeAgent.accent} />
      <a className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-[var(--surface-base)] px-4 py-2 text-sm text-[var(--text-primary)] shadow-[var(--shadow-float)] focus:not-sr-only" href="#conversation">Saltar a la conversación</a>
      <section className="relative z-10 flex min-h-screen w-full flex-col overflow-hidden xl:h-screen xl:min-h-0" ref={shell}>
        <div className="shrink-0" data-entrance><AppHeader theme={theme} onToggleTheme={toggleTheme} /></div>
        <div className="glass-grid resizable-layout grid min-h-0 flex-1 gap-4 p-3 pt-0 sm:gap-5 sm:p-4 sm:pt-0 lg:grid-cols-[230px_minmax(0,1fr)] xl:gap-0 xl:p-5 xl:pt-0" style={{ '--rail-width': `${panelSizes.rail}px`, '--chat-width': `${panelSizes.chat}px` } as CSSProperties}>
          <div className="min-h-0 min-w-0 lg:row-start-1 xl:row-auto xl:overflow-hidden" data-entrance><AgentRail activeAgentId={activeAgentId} activeChatId={activeChat.id} chatSessions={activeSessions} onCreateChat={createChat} onDeleteChat={deleteChat} onRenameChat={renameChat} onSelectAgent={setActiveAgentId} onSelectChat={selectChat} /></div>
          <button aria-label="Ajustar ancho del panel de especialistas" className="resize-handle hidden xl:flex" onKeyDown={(event) => { if (event.key === 'ArrowLeft') resizeWithKeyboard('rail', -1); if (event.key === 'ArrowRight') resizeWithKeyboard('rail', 1) }} onPointerDown={(event) => beginResize('rail', event)} type="button"><GripVertical size={15} aria-hidden="true" /></button>
          <div className="min-h-0 min-w-0 lg:row-start-1 xl:row-auto xl:overflow-hidden" data-entrance><Suspense fallback={<div aria-label="Cargando escenario 3D" className="grid min-h-[360px] place-items-center bg-[var(--canvas)] text-sm text-[var(--text-muted)] sm:min-h-[500px] xl:h-full xl:min-h-0">Preparando escenario 3D…</div>}><AvatarStage agent={activeAgent} theme={theme} voiceExpression={voiceExpression} /></Suspense></div>
          <button aria-label="Ajustar ancho del panel de conversación" className="resize-handle hidden xl:flex" onKeyDown={(event) => { if (event.key === 'ArrowLeft') resizeWithKeyboard('chat', 1); if (event.key === 'ArrowRight') resizeWithKeyboard('chat', -1) }} onPointerDown={(event) => beginResize('chat', event)} type="button"><GripVertical size={15} aria-hidden="true" /></button>
          <div className="min-h-0 min-w-0 lg:col-span-2 xl:col-span-1 xl:overflow-hidden" data-entrance><ChatPanel agent={activeAgent} chat={activeChat} onAvatarExpressionChange={setVoiceExpression} onMessagesChange={updateMessages} theme={theme} /></div>
        </div>
      </section>
    </main>
  )
}

export default App
