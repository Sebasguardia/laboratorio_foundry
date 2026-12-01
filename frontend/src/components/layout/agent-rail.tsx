import { BriefcaseBusiness, ChevronRight, Cpu } from 'lucide-react'
import { agents } from '../../data/agents'
import type { AgentId } from '../../types/agent'

interface AgentRailProps {
  activeAgentId: AgentId
  onSelectAgent: (agentId: AgentId) => void
}

const icons = { nova: BriefcaseBusiness, mia: Cpu }

export const AgentRail = ({ activeAgentId, onSelectAgent }: AgentRailProps) => (
  <aside className="h-full border-b border-[var(--line-subtle)] bg-[var(--surface-raised)] p-4 xl:overflow-y-auto xl:border-r xl:border-b-0 xl:p-5">
    <div className="mb-4 flex items-center justify-between px-1">
      <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">ESPECIALISTAS</p>
      <span className="text-xs text-[var(--text-muted)]">02</span>
    </div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
      {Object.values(agents).map((agent) => {
        const Icon = icons[agent.id]
        const isActive = agent.id === activeAgentId

        return (
          <button
            aria-pressed={isActive}
            className={`group flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition duration-200 ${isActive ? 'border-[var(--line-strong)] bg-[var(--surface-base)] shadow-[var(--shadow-soft)]' : 'border-transparent hover:border-[var(--line-subtle)] hover:bg-[var(--surface-soft)]'}`}
            key={agent.id}
            onClick={() => onSelectAgent(agent.id)}
            type="button"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: agent.accent }}>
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
    <div className="mt-5 hidden rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] p-4 xl:block">
      <p className="text-xs font-medium text-[var(--text-secondary)]">Sesión independiente</p>
      <p className="mt-1.5 text-xs leading-5 text-[var(--text-muted)]">Cada consulta se procesa sin memoria conversacional.</p>
    </div>
  </aside>
)
