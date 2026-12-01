import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Bot, LoaderCircle, Mic, RotateCcw, SendHorizontal, Sparkles, Square, UserRound, Volume2, VolumeX } from 'lucide-react'
import { AudioWave } from '../voice/audio-wave'
import { useVoice } from '../../hooks/use-voice'
import { AgentApiError, requestAgentReply } from '../../services/agent-client'
import type { AgentProfile } from '../../types/agent'
import type { AvatarExpression } from '../avatar/robot-avatar'
import type { ChatMessage } from '../../types/chat'

interface ChatPanelProps {
  agent: AgentProfile
  onAvatarExpressionChange: (expression: AvatarExpression | null) => void
}

const messageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const makeGreeting = (agent: AgentProfile): ChatMessage => ({ id: messageId(), role: 'assistant', content: agent.greeting })

export const ChatPanel = ({ agent, onAvatarExpressionChange }: ChatPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [makeGreeting(agent)])
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const activeRequest = useRef<AbortController | null>(null)
  const requestVersion = useRef(0)
  const [apiError, setApiError] = useState<string | null>(null)
  const { audioLevel, error: voiceError, isListening, isSpeaking, isSpeechSupported, speak, startListening, stopListening, stopSpeaking, transcript } = useVoice()

  useEffect(() => {
    requestVersion.current += 1
    activeRequest.current?.abort()
    activeRequest.current = null
    stopListening()
    stopSpeaking()
    setMessages([makeGreeting(agent)])
    setInput('')
    setIsThinking(false)
    setApiError(null)
  }, [agent, stopListening, stopSpeaking])

  useEffect(() => () => activeRequest.current?.abort(), [])
  useEffect(() => { if (transcript) setInput(transcript) }, [transcript])
  useEffect(() => { onAvatarExpressionChange(isSpeaking ? 'speaking' : isListening || isThinking ? 'thinking' : null) }, [isListening, isSpeaking, isThinking, onAvatarExpressionChange])
  useEffect(() => () => onAvatarExpressionChange(null), [onAvatarExpressionChange])

  const sendPrompt = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim()
    if (!prompt || isThinking) return
    stopListening()
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    const currentRequest = ++requestVersion.current
    setMessages((current) => [...current, { id: messageId(), role: 'user', content: prompt }])
    setInput('')
    setIsThinking(true)
    setApiError(null)

    try {
      const reply = await requestAgentReply(agent.id, prompt, controller.signal)
      if (currentRequest !== requestVersion.current) return
      setMessages((current) => [...current, { id: messageId(), role: 'assistant', content: reply }])
      if (autoSpeak) speak(reply)
    } catch (error) {
      if (controller.signal.aborted || currentRequest !== requestVersion.current) return
      setApiError(error instanceof AgentApiError ? error.message : 'No se pudo conectar con el backend.')
    } finally {
      if (currentRequest === requestVersion.current) setIsThinking(false)
    }
  }

  const resetConversation = () => {
    requestVersion.current += 1
    activeRequest.current?.abort()
    activeRequest.current = null
    stopListening()
    stopSpeaking()
    setMessages([makeGreeting(agent)])
    setInput('')
    setIsThinking(false)
    setApiError(null)
  }

  return (
    <aside aria-label="Panel de conversación" className="flex h-full min-h-[570px] flex-col bg-[var(--surface-base)] xl:min-h-0 xl:overflow-hidden xl:border-l xl:border-[var(--line-subtle)]" id="conversation" tabIndex={-1}>
      <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[var(--line-subtle)] px-5 py-5 sm:px-6">
        <div><p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">ESPACIO DE CONSULTA</p><div className="mt-2 flex items-center gap-2"><h2 className="text-lg font-semibold tracking-tight">Conversación</h2><span className="size-1.5 rounded-full" style={{ background: agent.accent, boxShadow: `0 0 12px ${agent.accent}` }} /></div></div>
        <button aria-label="Reiniciar conversación visible" className="grid size-9 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--line-strong)] hover:text-[var(--text-primary)]" onClick={resetConversation} title="Reiniciar conversación" type="button"><RotateCcw size={16} aria-hidden="true" /></button>
      </div>

      <div aria-live="polite" className="min-h-[220px] flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 xl:min-h-0" role="log">
        {messages.map((message) => {
          const isAssistant = message.role === 'assistant'
          return <article className={`flex gap-2.5 ${isAssistant ? '' : 'flex-row-reverse'}`} key={message.id}>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: isAssistant ? agent.accent : 'var(--text-secondary)' }}>{isAssistant ? <Bot size={14} aria-hidden="true" /> : <UserRound size={14} aria-hidden="true" />}</span>
            <div className={`group max-w-[82%] rounded-2xl px-3.5 py-3 text-sm leading-6 ${isAssistant ? 'rounded-tl-md border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-secondary)]' : 'rounded-tr-md bg-[var(--surface-raised)] text-[var(--text-primary)]'}`}>
              {isAssistant ? <ReactMarkdown>{message.content}</ReactMarkdown> : message.content}
              {isAssistant && <button aria-label={`Escuchar respuesta de ${agent.name}`} className="mt-1 grid size-6 place-items-center rounded-md text-[var(--text-muted)] opacity-0 transition hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)] group-hover:opacity-100 focus:opacity-100" onClick={() => speak(message.content)} type="button"><Volume2 size={13} aria-hidden="true" /></button>}
            </div>
          </article>
        })}
        {isThinking && <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]"><span className="grid size-7 place-items-center rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: agent.accent }}><LoaderCircle className="animate-spin" size={14} aria-hidden="true" /></span>{agent.name} está analizando tu consulta…</div>}
      </div>

      <div className="shrink-0 border-t border-[var(--line-subtle)] p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-[10px] font-bold tracking-[0.16em] text-[var(--text-muted)]">CONSULTAS SUGERIDAS</p><Sparkles size={14} style={{ color: agent.accent }} aria-hidden="true" /></div>
        <div className="mb-4 flex snap-x gap-2 overflow-x-auto pb-1">{agent.suggestedPrompts.map((suggestion) => <button className="shrink-0 snap-start rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-3 py-2 text-left text-xs leading-4 text-[var(--text-secondary)] transition hover:border-[var(--line-strong)] hover:text-[var(--text-primary)] disabled:cursor-wait disabled:opacity-60" disabled={isThinking} key={suggestion} onClick={() => sendPrompt(suggestion)} type="button">{suggestion}</button>)}</div>

        <div className="mb-2 flex items-center justify-between rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-2.5 py-1.5">
          <button aria-label={isListening ? 'Finalizar dictado' : 'Iniciar reconocimiento por voz'} className={`grid size-8 place-items-center rounded-lg transition ${isListening ? 'bg-[var(--danger)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]'}`} disabled={!isSpeechSupported || isThinking} onClick={isListening ? stopListening : startListening} title={isSpeechSupported ? (isListening ? 'Finalizar dictado' : 'Dictar una consulta') : 'Reconocimiento no compatible'} type="button">{isListening ? <Square size={13} fill="currentColor" aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}</button>
          <AudioWave accent={agent.accent} isActive={isListening || isSpeaking} level={isListening ? audioLevel : isSpeaking ? 0.65 : 0} />
          <button aria-label={autoSpeak ? 'Desactivar lectura automática' : 'Activar lectura automática'} aria-pressed={autoSpeak} className={`grid size-8 place-items-center rounded-lg transition ${autoSpeak ? 'text-white' : 'text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]'}`} onClick={() => setAutoSpeak((current) => !current)} style={autoSpeak ? { background: agent.accent } : undefined} title="Lectura automática" type="button">{autoSpeak ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}</button>
        </div>

        <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--surface-soft)] p-2 focus-within:border-[var(--focus-ring)]"><textarea aria-label="Escribe una consulta" className="block min-h-16 w-full resize-none bg-transparent px-2 py-1 text-sm leading-5 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]" disabled={isThinking} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendPrompt(input) } }} placeholder={isListening ? 'Escuchando…' : `Consulta a ${agent.name}…`} value={input} /><div className="flex items-center justify-between gap-3 px-1 pt-1"><span className="text-[11px] text-[var(--text-muted)]">{isListening ? 'Habla y pulsa ■ para terminar' : isSpeechSupported ? 'Micrófono para dictar · Enter para enviar' : 'Enter para enviar'}</span><button aria-label="Enviar consulta" className="grid size-9 place-items-center rounded-xl text-white transition disabled:cursor-not-allowed disabled:opacity-40" disabled={!input.trim() || isThinking} onClick={() => sendPrompt(input)} style={{ background: agent.accent, boxShadow: `0 8px 22px ${agent.accent}55` }} type="button"><SendHorizontal size={16} aria-hidden="true" /></button></div></div>
        {(apiError ?? voiceError) && <p className="mt-2 text-center text-[11px] text-[var(--danger)]">{apiError ?? voiceError}</p>}
        <p className="mt-3 text-center text-[11px] text-[var(--text-muted)]">Voz local del navegador · consulta independiente vía Flask</p>
      </div>
    </aside>
  )
}
