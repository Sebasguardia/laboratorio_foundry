import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LoaderCircle, Mic, Square, Volume2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useEffect } from 'react'
import type { AvatarExpression } from '../avatar/robot-avatar'
import { AudioWave } from './audio-wave'
import type { AgentProfile } from '../../types/agent'

interface VoiceModeProps {
  agent: AgentProfile
  audioLevel: number
  error: string | null
  expression: AvatarExpression
  isListening: boolean
  isOpen: boolean
  isSpeaking: boolean
  isThinking: boolean
  onClose: () => void
  onToggleListening: () => void
  transcript: string
}

const statusFor = ({ isListening, isThinking, isSpeaking, transcript }: Pick<VoiceModeProps, 'isListening' | 'isThinking' | 'isSpeaking' | 'transcript'>) => {
  if (isSpeaking) return 'Te estoy respondiendo'
  if (isThinking) return 'Analizando tu consulta'
  if (isListening) return transcript || 'Te escucho…'
  if (transcript) return 'Consulta enviada'
  return 'Pulsa el micrófono para hablar'
}

export const VoiceMode = ({ agent, audioLevel, error, expression: _expression, isListening, isOpen, isSpeaking, isThinking, onClose, onToggleListening, transcript }: VoiceModeProps) => {
  const reducedMotion = useReducedMotion()
  const active = isListening || isThinking || isSpeaking
  const status = statusFor({ isListening, isThinking, isSpeaking, transcript })

  useEffect(() => {
    document.body.classList.toggle('voice-mode-active', isOpen)
    return () => document.body.classList.remove('voice-mode-active')
  }, [isOpen])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.section
          animate={{ opacity: 1 }}
          aria-label={`Modo de voz con ${agent.name}`}
          className="fixed inset-0 z-[100] overflow-hidden bg-transparent text-[var(--text-primary)]"
          exit={{ opacity: 0 }}
          initial={reducedMotion ? false : { opacity: 0 }}
          role="dialog"
          transition={{ duration: reducedMotion ? 0 : 0.24 }}
        >
          {/* El escenario principal queda vivo detrás de este panel. No se crea
              un segundo Canvas ni se vuelve a cargar el VRM al abrir el micrófono. */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_12%,rgba(4,7,15,0.82)_88%)]" />

          <header className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between p-5 sm:p-7">
            <div className="rounded-2xl border border-[var(--line-subtle)] bg-[var(--surface-float)] px-3.5 py-3 backdrop-blur-xl">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--text-muted)]">MODO DE VOZ</p>
              <p className="mt-1 text-sm font-semibold">{agent.name} <span className="font-normal text-[var(--text-secondary)]">/ {agent.role}</span></p>
            </div>
            <button aria-label="Cerrar modo de voz" className="pointer-events-auto grid size-10 place-items-center rounded-xl border border-[var(--line-subtle)] bg-[var(--surface-float)] text-[var(--text-secondary)] backdrop-blur-xl transition hover:border-[var(--line-strong)] hover:text-[var(--text-primary)]" onClick={onClose} type="button"><X size={18} aria-hidden="true" /></button>
          </header>

          <div className="absolute inset-x-5 bottom-7 z-10 mx-auto flex max-w-md flex-col items-center sm:bottom-10">
            <motion.div animate={active && !reducedMotion ? { y: [0, -3, 0] } : { y: 0 }} className="mb-5 min-h-14 max-w-full text-center" transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}>
              <p aria-live="polite" className="text-base font-medium text-[var(--text-primary)]">{status}</p>
              {isListening && transcript && <p className="mt-2 line-clamp-2 text-sm text-[var(--text-secondary)]">“{transcript}”</p>}
              {error && <p className="mt-2 text-xs text-[var(--danger)]">{error}</p>}
            </motion.div>

            <div className="mb-5 flex items-center gap-3 rounded-full border border-[var(--line-subtle)] bg-[var(--surface-float)] px-4 py-2 backdrop-blur-xl">
              {isThinking ? <LoaderCircle className="animate-spin" size={16} style={{ color: agent.accent }} aria-hidden="true" /> : isSpeaking ? <Volume2 size={16} style={{ color: agent.accent }} aria-hidden="true" /> : <span className="size-2 rounded-full" style={{ background: agent.accent, boxShadow: `0 0 14px ${agent.accent}` }} />}
              <AudioWave accent={agent.accent} isActive={active} level={isListening ? audioLevel : isSpeaking ? 0.7 : 0} />
            </div>

            <button
              aria-label={isListening ? 'Terminar dictado' : 'Hablar con el agente'}
              aria-pressed={isListening}
              className={`pointer-events-auto grid size-[76px] place-items-center rounded-full border transition duration-300 focus:outline-none focus:ring-4 focus:ring-[var(--focus-ring)] disabled:cursor-wait disabled:opacity-60 ${isListening ? 'border-white/40 text-white' : 'border-[var(--line-strong)] bg-[var(--surface-float)] text-[var(--text-primary)]'}`}
              disabled={isThinking || isSpeaking}
              onClick={onToggleListening}
              style={isListening ? { background: agent.accent, boxShadow: `0 0 0 10px ${agent.accent}20, 0 18px 60px ${agent.accent}70` } : { boxShadow: `0 12px 42px ${agent.accent}32` }}
              type="button"
            >
              {isListening ? <Square fill="currentColor" size={23} aria-hidden="true" /> : <Mic size={27} aria-hidden="true" />}
            </button>
            <p className="mt-4 text-center text-xs text-[var(--text-muted)]">{isListening ? 'Pulsa para terminar y enviar' : 'Tu consulta se enviará al terminar de hablar'}</p>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
    ,
    document.body,
  )
}
