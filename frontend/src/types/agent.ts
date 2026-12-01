export type AgentId = 'nova' | 'mia'

export interface AgentProfile {
  id: AgentId
  name: string
  role: string
  accent: string
  greeting: string
  suggestedPrompts: string[]
}
