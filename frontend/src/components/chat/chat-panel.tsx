import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Bot, LoaderCircle, Mic, RotateCcw, SendHorizontal, Sparkles, Square, UserRound, Volume2, VolumeX } from 'lucide-react'
import { AudioWave } from '../voice/audio-wave'
import { VoiceMode } from '../voice/voice-mode'
import { useVoice } from '../../hooks/use-voice'
import { AgentApiError, requestAgentReply } from '../../services/agent-client'
import { requestNeuralSpeech } from '../../services/speech-client'
import type { AgentProfile } from '../../types/agent'
import type { AvatarExpression } from '../avatar/robot-avatar'
import type { ChatMessage, ChatSession } from '../../types/chat'
import type { Theme } from '../../types/theme'

interface ChatPanelProps {
  agent: AgentProfile
  chat: ChatSession
  onAvatarExpressionChange: (expression: AvatarExpression | null) => void
  onMessagesChange: (messages: ChatMessage[]) => void
  theme: Theme
}

const messageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const makeGreeting = (agent: AgentProfile): ChatMessage => ({ id: messageId(), role: 'assistant', content: agent.greeting })

export const ChatPanel = ({ agent, chat, onAvatarExpressionChange, onMessagesChange, theme }: ChatPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>(chat.messages)
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [isVoiceModeOpen, setIsVoiceModeOpen] = useState(false)
  const [voiceModeListeningSession, setVoiceModeListeningSession] = useState(false)
  const [isNeuralSpeaking, setIsNeuralSpeaking] = useState(false)
  const activeRequest = useRef<AbortController | null>(null)
  const neuralAudio = useRef<HTMLAudioElement | null>(null)
  const neuralAudioUrl = useRef<string | null>(null)
  const requestVersion = useRef(0)
  const [apiError, setApiError] = useState<string | null>(null)
  const { audioLevel, error: voiceError, isListening, isSpeaking, isSpeechSupported, speak, startListening, stopListening, stopSpeaking, transcript } = useVoice()

  const stopNeuralSpeech = () => {
    neuralAudio.current?.pause()
    neuralAudio.current = null
    if (neuralAudioUrl.current) URL.revokeObjectURL(neuralAudioUrl.current)
    neuralAudioUrl.current = null
    setIsNeuralSpeaking(false)
  }

  const speakResponse = async (text: string) => {
    stopSpeaking()
    stopNeuralSpeech()

    try {
      const audioBlob = await requestNeuralSpeech(agent.id, text)
      const audioUrl = URL.createObjectURL(audioBlob)
      const audio = new Audio(audioUrl)
      neuralAudio.current = audio
      neuralAudioUrl.current = audioUrl
      audio.onplay = () => setIsNeuralSpeaking(true)
      audio.onended = () => stopNeuralSpeech()
      audio.onerror = () => stopNeuralSpeech()
      await audio.play()
    } catch {
      // Conserva la voz local si Azure Speech aún no fue configurado o falla temporalmente.
      speak(text)
    }
  }

  useEffect(() => {
    requestVersion.current += 1
    activeRequest.current?.abort()
    activeRequest.current = null
    stopListening()
    stopSpeaking()
    stopNeuralSpeech()
    setMessages(chat.messages)
    setInput('')
    setIsThinking(false)
    setApiError(null)
    setIsVoiceModeOpen(false)
    setVoiceModeListeningSession(false)
  }, [agent, chat.id, stopListening, stopSpeaking])

  useEffect(() => () => {
    activeRequest.current?.abort()
    stopNeuralSpeech()
  }, [])
  useEffect(() => { if (transcript) setInput(transcript) }, [transcript])
  const isAgentSpeaking = isSpeaking || isNeuralSpeaking
  useEffect(() => { onAvatarExpressionChange(isAgentSpeaking ? 'speaking' : isListening || isThinking ? 'thinking' : null) }, [isAgentSpeaking, isListening, isThinking, onAvatarExpressionChange])
  useEffect(() => () => onAvatarExpressionChange(null), [onAvatarExpressionChange])

  const appendMessage = (message: ChatMessage) => {
    setMessages((current) => {
      const next = [...current, message]
      onMessagesChange(next)
      return next
    })
  }

  const sendPrompt = async (rawPrompt: string, shouldSpeakResponse = false) => {
    const prompt = rawPrompt.trim()
    if (!prompt || isThinking) return
    stopListening()
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    const currentRequest = ++requestVersion.current
    appendMessage({ id: messageId(), role: 'user', content: prompt })
    setInput('')
    setIsThinking(true)
    setApiError(null)

    try {
      const reply = await requestAgentReply(agent.id, prompt, controller.signal)
      if (currentRequest !== requestVersion.current) return
      appendMessage({ id: messageId(), role: 'assistant', content: reply })
      if (autoSpeak || shouldSpeakResponse) void speakResponse(reply)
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
    stopNeuralSpeech()
    const greeting = [makeGreeting(agent)]
    setMessages(greeting)
    onMessagesChange(greeting)
    setInput('')
    setIsThinking(false)
    setApiError(null)
  }

  const openVoiceMode = () => {
    if (!isSpeechSupported || isThinking) return
    setIsVoiceModeOpen(true)
    setVoiceModeListeningSession(true)
    startListening()
  }

  const closeVoiceMode = () => {
    stopListening()
    stopSpeaking()
    stopNeuralSpeech()
    setIsVoiceModeOpen(false)
    setVoiceModeListeningSession(false)
  }

  const toggleVoiceModeListening = () => {
    if (isListening) {
      stopListening()
      return
    }
    setVoiceModeListeningSession(true)
    startListening()
  }

  useEffect(() => {
    if (!isVoiceModeOpen || !voiceModeListeningSession || isListening || isThinking || !transcript.trim()) return
    setVoiceModeListeningSession(false)
    void sendPrompt(transcript, true)
  }, [isListening, isThinking, isVoiceModeOpen, transcript, voiceModeListeningSession])

  return (
    <aside aria-label="Panel de conversación" className="glass-panel flex h-full min-h-[570px] flex-col rounded-2xl xl:min-h-0 xl:overflow-hidden" id="conversation" tabIndex={-1}>
      <div className="relative shrink-0 flex items-start justify-between gap-4 overflow-hidden border-b border-[var(--line-subtle)] px-5 py-5 sm:px-6">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,var(--violet),var(--cyan),transparent)] opacity-50" />
        <div><p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">ESPACIO DE CONSULTA</p><div className="mt-2 flex items-center gap-2"><h2 className="max-w-[260px] truncate text-lg font-bold tracking-tight" title={chat.title}>{chat.title}</h2><span className="size-1.5 shrink-0 rounded-full" style={{ background: agent.accent, boxShadow: `0 0 12px ${agent.accent}` }} /></div><p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]"><span className="size-1.5 rounded-full" style={{ background: agent.accent }} />{agent.name} · {agent.role}</p></div>
        <button aria-label="Reiniciar esta conversación" className="grid size-9 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--cyan)] hover:bg-[var(--surface-raised)] hover:text-[var(--cyan)]" onClick={resetConversation} title="Reiniciar este chat" type="button"><RotateCcw size={16} aria-hidden="true" /></button>
      </div>

      <div aria-live="polite" className="scrollbar-hide min-h-[220px] flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 xl:min-h-0" role="log">
        {messages.map((message) => {
          const isAssistant = message.role === 'assistant'
          return <article className={`flex gap-2.5 ${isAssistant ? '' : 'flex-row-reverse'}`} key={message.id}>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: isAssistant ? agent.accent : 'var(--text-secondary)', boxShadow: isAssistant ? `0 0 14px ${agent.accent}20` : undefined }}>{isAssistant ? <Bot size={14} aria-hidden="true" /> : <UserRound size={14} aria-hidden="true" />}</span>
            <div className={`group max-w-[82%] rounded-2xl px-3.5 py-3 text-sm leading-6 shadow-[0_8px_22px_rgba(2,11,32,0.08)] backdrop-blur-md ${isAssistant ? 'rounded-tl-md border border-[var(--line-subtle)] bg-[var(--surface-soft)] text-[var(--text-secondary)]' : 'rounded-tr-md border border-white/15 bg-[linear-gradient(135deg,rgba(167,139,250,0.84),rgba(34,211,238,0.76))] text-white'}`}>
              {isAssistant ? <ReactMarkdown>{message.content}</ReactMarkdown> : message.content}
              {isAssistant && <button aria-label={`Escuchar respuesta de ${agent.name}`} className="mt-1 grid size-6 place-items-center rounded-md text-[var(--text-muted)] opacity-0 transition hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)] group-hover:opacity-100 focus:opacity-100" onClick={() => void speakResponse(message.content)} type="button"><Volume2 size={13} aria-hidden="true" /></button>}
            </div>
          </article>
        })}
        {isThinking && <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]"><span className="grid size-7 place-items-center rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)]" style={{ color: agent.accent }}><LoaderCircle className="animate-spin" size={14} aria-hidden="true" /></span>{agent.name} está analizando tu consulta…</div>}
      </div>

      <div className="shrink-0 border-t border-[var(--line-subtle)] p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-[10px] font-bold tracking-[0.16em] text-[var(--text-muted)]">CONSULTAS SUGERIDAS</p><Sparkles size={14} style={{ color: agent.accent }} aria-hidden="true" /></div>
        <div className="scrollbar-hide mb-4 flex snap-x gap-2 overflow-x-auto pb-1">{agent.suggestedPrompts.map((suggestion) => <button className="shrink-0 snap-start rounded-lg border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-3 py-2 text-left text-xs leading-4 text-[var(--text-secondary)] transition hover:border-[var(--cyan)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)] disabled:cursor-wait disabled:opacity-60" disabled={isThinking} key={suggestion} onClick={() => sendPrompt(suggestion)} type="button">{suggestion}</button>)}</div>

        <div className="mb-2 flex items-center justify-between rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-soft)] px-2.5 py-1.5">
          <button aria-label="Abrir modo de voz" className="grid size-8 place-items-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]" disabled={!isSpeechSupported || isThinking} onClick={openVoiceMode} title={isSpeechSupported ? 'Hablar con el agente' : 'Reconocimiento no compatible'} type="button"><Mic size={16} aria-hidden="true" /></button>
          <AudioWave accent={agent.accent} isActive={isListening || isAgentSpeaking} level={isListening ? audioLevel : isAgentSpeaking ? 0.65 : 0} />
          <button aria-label={autoSpeak ? 'Desactivar lectura automática' : 'Activar lectura automática'} aria-pressed={autoSpeak} className={`grid size-8 place-items-center rounded-lg transition ${autoSpeak ? 'text-white' : 'text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]'}`} onClick={() => setAutoSpeak((current) => !current)} style={autoSpeak ? { background: agent.accent } : undefined} title="Lectura automática" type="button">{autoSpeak ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}</button>
        </div>

        <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--surface-soft)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition focus-within:border-[var(--cyan)] focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.11)]"><textarea aria-label="Escribe una consulta" className="block min-h-16 w-full resize-none bg-transparent px-2 py-1 text-sm leading-5 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]" disabled={isThinking} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendPrompt(input) } }} placeholder={isListening ? 'Escuchando…' : `Consulta a ${agent.name}…`} value={input} /><div className="flex items-center justify-between gap-3 px-1 pt-1"><span className="text-[11px] text-[var(--text-muted)]">{isListening ? 'Habla y pulsa ■ para terminar' : isSpeechSupported ? 'Micrófono para dictar · Enter para enviar' : 'Enter para enviar'}</span><button aria-label="Enviar consulta" className="grid size-9 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--violet),var(--cyan))] text-white shadow-[0_8px_22px_var(--glow-nova)] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40" disabled={!input.trim() || isThinking} onClick={() => sendPrompt(input)} type="button"><SendHorizontal size={16} aria-hidden="true" /></button></div></div>
        {(apiError ?? voiceError) && <p className="mt-2 text-center text-[11px] text-[var(--danger)]">{apiError ?? voiceError}</p>}
        <p className="mt-3 text-center text-[11px] text-[var(--text-muted)]">Historial guardado solo en este navegador · consultas independientes vía Flask</p>
      </div>
      <VoiceMode agent={agent} audioLevel={audioLevel} error={voiceError} expression={isAgentSpeaking ? 'speaking' : isListening || isThinking ? 'thinking' : 'idle'} isListening={isListening} isOpen={isVoiceModeOpen} isSpeaking={isAgentSpeaking} isThinking={isThinking} onClose={closeVoiceMode} onToggleListening={toggleVoiceModeListening} transcript={transcript} />
    </aside>
  )
}
