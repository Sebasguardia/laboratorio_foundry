import type { AgentId } from '../types/agent'

const defaultApiBaseUrl = import.meta.env.PROD ? '' : 'http://127.0.0.1:5000'
const apiBaseUrl = (import.meta.env.VITE_API_URL ?? defaultApiBaseUrl).replace(/\/$/, '')

export class AgentApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message)
    this.name = 'AgentApiError'
  }
}

export const checkBackendHealth = async (signal?: AbortSignal): Promise<boolean> => {
  try {
    const response = await fetch(`${apiBaseUrl}/api/health`, { method: 'GET', signal })
    return response.ok
  } catch {
    return false
  }
}

export const requestAgentReply = async (
  agentId: AgentId,
  message: string,
  signal?: AbortSignal,
  previousResponseId?: string,
): Promise<{ reply: string; responseId?: string }> => {
  const response = await fetch(`${apiBaseUrl}/api/chat`, {
    body: JSON.stringify({ agentId, message, ...(previousResponseId ? { previousResponseId } : {}) }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
    signal,
  })

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const errorMessage = typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
      ? payload.error
      : 'No fue posible procesar la consulta.'
    throw new AgentApiError(errorMessage, response.status)
  }

  if (typeof payload !== 'object' || payload === null || !('reply' in payload) || typeof payload.reply !== 'string') {
    throw new AgentApiError('La respuesta del servidor no tiene el formato esperado.')
  }

  const responseId = 'responseId' in payload && typeof payload.responseId === 'string' ? payload.responseId : undefined
  return { reply: payload.reply, responseId }
}

export const streamAgentReply = async (
  agentId: AgentId,
  message: string,
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
  previousResponseId?: string,
): Promise<{ reply: string; responseId?: string }> => {
  const response = await fetch(`${apiBaseUrl}/api/chat/stream`, {
    body: JSON.stringify({ agentId, message, ...(previousResponseId ? { previousResponseId } : {}) }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
    signal,
  })

  if (!response.ok || !response.body) {
    const payload: unknown = await response.json().catch(() => null)
    const errorMessage = typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
      ? payload.error
      : 'No fue posible procesar la consulta.'
    throw new AgentApiError(errorMessage, response.status)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullReply = ''
  let responseId: string | undefined

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const dataText = line.slice(5).trim()
      if (!dataText) continue
      const event = JSON.parse(dataText) as { delta?: string; done?: boolean; responseId?: string | null; error?: string }
      if (event.error) throw new AgentApiError(event.error, 502)
      if (event.delta) {
        fullReply += event.delta
        onDelta(event.delta)
      }
      if (event.done && event.responseId) responseId = event.responseId
    }
  }

  if (!fullReply.trim()) {
    throw new AgentApiError('El agente no devolvió contenido de texto.')
  }

  return { reply: fullReply, responseId }
}
