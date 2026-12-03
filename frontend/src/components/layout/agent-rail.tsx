import { BriefcaseBusiness, Check, ChevronRight, Cpu, MessageSquareText, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { agents } from '../../data/agents'
import type { AgentId } from '../../types/agent'
import type { ChatSession } from '../../types/chat'

interface AgentRailProps {
  activeAgentId: AgentId
  activeChatId: string
  chatSessions: ChatSession[]
  onCreateChat: () => void
  onDeleteChat: (chatId: string) => void
  onRenameChat: (chatId: string, title: string) => void
  onSelectAgent: (agentId: AgentId) => void
  onSelectChat: (chatId: string) => void
}

const icons = { nova: BriefcaseBusiness, mia: Cpu }

export const AgentRail = ({
  activeAgentId,
  activeChatId,
  chatSessions,
  onCreateChat,
  onDeleteChat,
  onRenameChat,
  onSelectAgent,
  onSelectChat,
}: AgentRailProps) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredSessions = normalizedQuery
    ? chatSessions.filter(
        (chat) =>
          chat.title.toLowerCase().includes(normalizedQuery) ||
          chat.messages.some((message) => message.content.toLowerCase().includes(normalizedQuery)),
      )
    : chatSessions

  const startEditing = (chat: ChatSession) => {
    setEditingId(chat.id)
    setEditingTitle(chat.title)
  }

  const commitEditing = (chatId: string) => {
    if (editingTitle.trim()) onRenameChat(chatId, editingTitle)
    setEditingId(null)
  }

  return (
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
          <button aria-label={`Nueva conversación con ${agents[activeAgentId].name}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-white shadow-[0_8px_18px_var(--glow-mia)] transition hover:scale-105 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]" onClick={onCreateChat} style={{ background: `linear-gradient(135deg, ${agents[activeAgentId].accent}, var(--cyan))` }} title="Nueva conversación" type="button"><Plus size={16} aria-hidden="true" /></button>
        </div>

        <div className="mb-2.5 flex items-center gap-2 rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-2.5 py-1.5">
          <Search size={13} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            aria-label="Buscar en los chats"
            className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar chat…"
            type="text"
            value={searchQuery}
          />
          {searchQuery && (
            <button aria-label="Limpiar búsqueda" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" onClick={() => setSearchQuery('')} type="button">
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex max-h-44 gap-1.5 overflow-x-auto pb-1 sm:max-h-none xl:flex-col xl:overflow-y-auto xl:overflow-x-hidden">
          {filteredSessions.map((chat) => {
            const isActive = chat.id === activeChatId
            const isEditing = editingId === chat.id

            return (
              <div
                className={`group flex min-w-44 items-center gap-2 rounded-xl border px-3 py-2 backdrop-blur-md transition xl:min-w-0 ${isActive ? 'border-[var(--line-strong)] bg-[var(--surface-soft)] shadow-[var(--shadow-soft)]' : 'border-transparent hover:border-[var(--line-subtle)] hover:bg-[var(--surface-soft)]'}`}
                key={chat.id}
              >
                <MessageSquareText aria-hidden="true" className="shrink-0" size={15} style={{ color: isActive ? agents[activeAgentId].accent : 'var(--text-muted)' }} />
                {isEditing ? (
                  <div className="flex min-w-0 flex-1 items-center gap-1">
                    <input
                      autoFocus
                      className="min-w-0 flex-1 rounded bg-[var(--surface-raised)] px-1.5 py-0.5 text-xs text-[var(--text-primary)] outline-none"
                      onBlur={() => commitEditing(chat.id)}
                      onChange={(event) => setEditingTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') commitEditing(chat.id)
                        if (event.key === 'Escape') setEditingId(null)
                      }}
                      type="text"
                      value={editingTitle}
                    />
                    <button aria-label="Guardar nombre" className="text-[var(--success)]" onClick={() => commitEditing(chat.id)} type="button">
                      <Check size={13} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      aria-current={isActive ? 'page' : undefined}
                      className="min-w-0 flex-1 truncate text-left text-xs font-medium text-[var(--text-secondary)]"
                      onClick={() => onSelectChat(chat.id)}
                      type="button"
                    >
                      {chat.title}
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                      <button aria-label={`Renombrar ${chat.title}`} className="grid size-6 place-items-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]" onClick={() => startEditing(chat)} title="Renombrar" type="button">
                        <Pencil size={12} aria-hidden="true" />
                      </button>
                      <button aria-label={`Eliminar ${chat.title}`} className="grid size-6 place-items-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--danger)]" onClick={() => onDeleteChat(chat.id)} title="Eliminar" type="button">
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })}
          {filteredSessions.length === 0 && (
            <p className="px-2 py-3 text-center text-xs text-[var(--text-muted)]">No hay chats que coincidan.</p>
          )}
        </div>
      </div>
    </aside>
  )
}
