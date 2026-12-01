import type { AgentId } from '../types/agent'

const defaultApiBaseUrl = import.meta.env.DEV ? 'http://127.0.0.1:5000' : ''
const apiBaseUrl = (import.meta.env.VITE_API_URL ?? defaultApiBaseUrl).replace(/\/$/, '')

/** Solicita un MP3 al backend; la clave de Azure nunca llega al navegador. */
export const requestNeuralSpeech = async (agentId: AgentId, text: string, signal?: AbortSignal): Promise<Blob> => {
  const response = await fetch(`${apiBaseUrl}/api/speech`, {
    body: JSON.stringify({ agentId, text }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
    signal,
  })

  if (!response.ok) throw new Error('La voz neuronal no está disponible.')
  return response.blob()
}
