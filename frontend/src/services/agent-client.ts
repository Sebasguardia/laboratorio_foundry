import type { AgentId } from '../types/agent'

// En producción Flask sirve la interfaz y la API desde el mismo dominio.
// VITE_API_URL solo es necesario durante el desarrollo con servidores separados.
const defaultApiBaseUrl = import.meta.env.DEV ? 'http://127.0.0.1:5000' : ''
const apiBaseUrl = (import.meta.env.VITE_API_URL ?? defaultApiBaseUrl).replace(/\/$/, '')

export class AgentApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message)
    this.name = 'AgentApiError'
  }
}

export const requestAgentReply = async (agentId: AgentId, message: string, signal?: AbortSignal): Promise<string> => {
  const response = await fetch(`${apiBaseUrl}/api/chat`, {
    body: JSON.stringify({ agentId, message }),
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

  return payload.reply
}
