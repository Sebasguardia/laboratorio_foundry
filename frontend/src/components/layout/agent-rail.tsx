import { BriefcaseBusiness, ChevronRight, Cpu, MessageSquareText, Plus } from 'lucide-react'
import { agents } from '../../data/agents'
import type { AgentId } from '../../types/agent'
import type { ChatSession } from '../../types/chat'

interface AgentRailProps {
  activeAgentId: AgentId
  activeChatId: string
  chatSessions: ChatSession[]
  onCreateChat: () => void
  onSelectAgent: (agentId: AgentId) => void
  onSelectChat: (chatId: string) => void
}

const icons = { nova: BriefcaseBusiness, mia: Cpu }

export const AgentRail = ({ activeAgentId, activeChatId, chatSessions, onCreateChat, onSelectAgent, onSelectChat }: AgentRailProps) => (
  <aside className="glass-panel h-full rounded-2xl p-4 xl:overflow-y-auto xl:p-5">
    <div className="mb-4 flex items-center justify-between px-1">
      <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">ESPECIALISTAS</p>
      <span className="rounded-md border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--cyan)]">02</span>
    </div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
      {Object.values(agents).map((agent) => {
        const Icon = icons[agent.id]
        const isActive = agent.id === activeAgentId

        return (
          <button
            aria-pressed={isActive}
            className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border p-3.5 text-left backdrop-blur-md transition duration-200 ${isActive ? 'border-[var(--line-strong)] bg-[var(--surface-soft)] shadow-[var(--shadow-soft)]' : 'border-transparent hover:border-[var(--line-subtle)] hover:bg-[var(--surface-soft)]'}`}
            key={agent.id}
            onClick={() => onSelectAgent(agent.id)}
            type="button"
          >
            {isActive && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-0.5 rounded-r-full" style={{ background: agent.accent, boxShadow: `0 0 14px ${agent.accent}` }} />}
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: agent.accent, boxShadow: isActive ? `0 0 18px ${agent.accent}24` : undefined }}>
              <Icon size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">{agent.name}</span>
              <span className="mt-0.5 block truncate text-xs text-[var(--text-muted)]">{agent.role}</span>
            </span>
            <ChevronRight className={`shrink-0 transition ${isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`} size={16} aria-hidden="true" />
          </button>
        )
      })}
    </div>
    <div className="mt-5 border-t border-[var(--line-subtle)] pt-4">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">CHATS DE {agents[activeAgentId].name}</p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Guardados en este dispositivo</p>
        </div>
        <button aria-label={`Crear nuevo chat con ${agents[activeAgentId].name}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-white shadow-[0_8px_18px_var(--glow-mia)] transition hover:scale-105 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]" onClick={onCreateChat} style={{ background: `linear-gradient(135deg, ${agents[activeAgentId].accent}, var(--cyan))` }} title="Nuevo chat" type="button"><Plus size={16} aria-hidden="true" /></button>
      </div>
      <div className="flex max-h-44 gap-1.5 overflow-x-auto pb-1 sm:max-h-none xl:flex-col xl:overflow-y-auto xl:overflow-x-hidden">
        {chatSessions.map((chat) => {
          const isActive = chat.id === activeChatId
          return <button aria-current={isActive ? 'page' : undefined} className={`flex min-w-44 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left backdrop-blur-md transition xl:min-w-0 ${isActive ? 'border-[var(--line-strong)] bg-[var(--surface-soft)] shadow-[var(--shadow-soft)]' : 'border-transparent hover:border-[var(--line-subtle)] hover:bg-[var(--surface-soft)]'}`} key={chat.id} onClick={() => onSelectChat(chat.id)} type="button">
            <MessageSquareText aria-hidden="true" className="shrink-0" size={15} style={{ color: isActive ? agents[activeAgentId].accent : 'var(--text-muted)' }} />
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-[var(--text-secondary)]">{chat.title}</span>
            {isActive && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: agents[activeAgentId].accent }} />}
          </button>
        })}
      </div>
    </div>
  </aside>
)
