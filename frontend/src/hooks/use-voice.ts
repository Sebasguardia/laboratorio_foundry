import { useCallback, useEffect, useRef, useState } from 'react'

const getRecognitionConstructor = () => window.SpeechRecognition ?? window.webkitSpeechRecognition

const recognitionErrorMessage = (error: AppSpeechRecognitionErrorEvent['error']) => {
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'Activa el permiso del micrófono para usar el dictado.'
  if (error === 'audio-capture') return 'No se detectó un micrófono disponible.'
  if (error === 'network') return 'El servicio de reconocimiento de voz no está disponible. Revisa tu conexión.'
  if (error === 'no-speech') return 'No se detectó voz. Intenta hablar más cerca del micrófono.'
  return 'No fue posible reconocer la voz. Inténtalo nuevamente.'
}

const textForSpeech = (text: string) => text
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/[*_#>`~]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

export const useVoice = () => {
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const recognition = useRef<AppSpeechRecognition | null>(null)
  const transcriptRef = useRef('')

  const isSpeechSupported = typeof window !== 'undefined' && Boolean(getRecognitionConstructor())

  const stopListening = useCallback(() => {
    recognition.current?.stop()
    recognition.current = null
    setIsListening(false)
  }, [])

  const startListening = useCallback(() => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setError('El reconocimiento de voz no es compatible con este navegador.')
      return
    }

    if (recognition.current) return

    setError(null)
    transcriptRef.current = ''
    setTranscript('')

    try {
      const voiceRecognition = new Recognition()
      voiceRecognition.lang = 'es-PE'
      // Una sola frase por pulsación termina al detectar silencio y garantiza
      // que el texto se copie al campo sin requerir un segundo micrófono.
      voiceRecognition.continuous = false
      voiceRecognition.interimResults = true
      voiceRecognition.onresult = (event) => {
        const text = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? '')
          .join('')
          .trim()
        transcriptRef.current = text
        setTranscript(text)
      }
      voiceRecognition.onerror = (event) => {
        if (event.error !== 'aborted') setError(recognitionErrorMessage(event.error))
      }
      voiceRecognition.onend = () => {
        if (transcriptRef.current) setTranscript(transcriptRef.current)
        if (recognition.current === voiceRecognition) recognition.current = null
        setIsListening(false)
      }
      recognition.current = voiceRecognition
      voiceRecognition.start()
      setIsListening(true)
    } catch {
      recognition.current = null
      setIsListening(false)
      setError('No fue posible iniciar el dictado. Revisa el permiso del micrófono.')
    }
  }, [])

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)
  }, [])

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) {
      setError('La síntesis de voz no está disponible en este navegador.')
      return
    }

    const content = textForSpeech(text)
    if (!content) return

    setError(null)
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(content)
    utterance.lang = 'es-PE'
    utterance.rate = 1
    utterance.pitch = 1
    const spanishVoice = window.speechSynthesis.getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith('es-pe'))
      ?? window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('es'))
    if (spanishVoice) utterance.voice = spanishVoice
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => {
      setIsSpeaking(false)
      setError('No fue posible reproducir la respuesta por voz.')
    }
    window.speechSynthesis.speak(utterance)
  }, [])

  useEffect(() => () => {
    recognition.current?.stop()
    window.speechSynthesis?.cancel()
  }, [])

  return {
    audioLevel: isListening ? 0.62 : 0,
    error,
    isListening,
    isSpeaking,
    isSpeechSupported,
    speak,
    startListening,
    stopListening,
    stopSpeaking,
    transcript,
  }
}
