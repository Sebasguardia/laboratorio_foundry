import type { AgentId } from '../types/agent'
import type { ChatMessage, ChatSession, MessageRole } from '../types/chat'

const sessionsKey = (agentId: AgentId) => `mta-intelligence:chat-sessions:${agentId}`
const activeSessionKey = (agentId: AgentId) => `mta-intelligence:active-chat:${agentId}`
const legacyHistoryKey = (agentId: AgentId) => `mta-intelligence:chat-history:${agentId}`

const isMessageRole = (value: unknown): value is MessageRole => value === 'assistant' || value === 'user'

const isChatMessage = (value: unknown): value is ChatMessage => {
  if (typeof value !== 'object' || value === null) return false
  const message = value as Partial<ChatMessage>
  return typeof message.id === 'string' && isMessageRole(message.role) && typeof message.content === 'string'
}

const isChatSession = (value: unknown): value is ChatSession => {
  if (typeof value !== 'object' || value === null) return false
  const session = value as Partial<ChatSession>
  return typeof session.id === 'string'
    && typeof session.title === 'string'
    && typeof session.createdAt === 'number'
    && typeof session.updatedAt === 'number'
    && Array.isArray(session.messages)
    && session.messages.every(isChatMessage)
}

const createId = () => `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const createChatSession = (greeting: ChatMessage): ChatSession => {
  const now = Date.now()
  return { id: createId(), title: 'Nuevo chat', createdAt: now, updatedAt: now, messages: [greeting] }
}

export const getChatTitle = (messages: ChatMessage[], currentTitle = 'Nuevo chat') => {
  const firstQuestion = messages.find((message) => message.role === 'user')?.content.trim()
  if (!firstQuestion) return currentTitle
  return firstQuestion.length > 36 ? `${firstQuestion.slice(0, 35).trimEnd()}…` : firstQuestion
}

export const loadChatSessions = (agentId: AgentId, greeting: ChatMessage): ChatSession[] => {
  if (typeof window === 'undefined') return [createChatSession(greeting)]

  try {
    const storedSessions = window.localStorage.getItem(sessionsKey(agentId))
    if (storedSessions) {
      const parsedSessions: unknown = JSON.parse(storedSessions)
      if (Array.isArray(parsedSessions) && parsedSessions.every(isChatSession) && parsedSessions.length > 0) {
        return parsedSessions.sort((first, second) => second.updatedAt - first.updatedAt)
      }
    }

    const legacyHistory = window.localStorage.getItem(legacyHistoryKey(agentId))
    if (legacyHistory) {
      const parsedHistory: unknown = JSON.parse(legacyHistory)
      if (Array.isArray(parsedHistory) && parsedHistory.every(isChatMessage) && parsedHistory.length > 0) {
        const now = Date.now()
        const migrated = [{ id: createId(), title: getChatTitle(parsedHistory), createdAt: now, updatedAt: now, messages: parsedHistory }]
        window.localStorage.setItem(sessionsKey(agentId), JSON.stringify(migrated))
        window.localStorage.removeItem(legacyHistoryKey(agentId))
        return migrated
      }
    }
  } catch {
    // Se crea una conversación nueva si el navegador bloquea o corrompe localStorage.
  }

  return [createChatSession(greeting)]
}

export const saveChatSessions = (agentId: AgentId, sessions: ChatSession[]) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(sessionsKey(agentId), JSON.stringify(sessions))
  } catch {
    // La interfaz continúa disponible aunque localStorage esté lleno o restringido.
  }
}

export const loadActiveChatId = (agentId: AgentId, sessions: ChatSession[]) => {
  if (typeof window === 'undefined') return sessions[0]?.id
  try {
    const storedId = window.localStorage.getItem(activeSessionKey(agentId))
    return storedId && sessions.some((session) => session.id === storedId) ? storedId : sessions[0]?.id
  } catch {
    return sessions[0]?.id
  }
}

export const saveActiveChatId = (agentId: AgentId, chatId: string) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(activeSessionKey(agentId), chatId)
  } catch {
    // No se interrumpe la selección actual si el navegador restringe el almacenamiento.
  }
}
