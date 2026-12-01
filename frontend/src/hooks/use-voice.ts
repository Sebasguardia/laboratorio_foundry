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
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const recognition = useRef<AppSpeechRecognition | null>(null)
  const audioContext = useRef<AudioContext | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const animationFrame = useRef<number | null>(null)

  const isSpeechSupported = typeof window !== 'undefined' && Boolean(getRecognitionConstructor())

  const stopAudioMeter = useCallback(() => {
    if (animationFrame.current) window.cancelAnimationFrame(animationFrame.current)
    animationFrame.current = null
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    void audioContext.current?.close()
    audioContext.current = null
    setAudioLevel(0)
  }, [])

  const startAudioMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return false

    const capturedStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const context = new AudioContext()
    await context.resume()
    const analyser = context.createAnalyser()
    analyser.fftSize = 64
    const source = context.createMediaStreamSource(capturedStream)
    source.connect(analyser)
    const samples = new Uint8Array(analyser.frequencyBinCount)

    stream.current = capturedStream
    audioContext.current = context

    const measure = () => {
      analyser.getByteFrequencyData(samples)
      const average = samples.reduce((sum, value) => sum + value, 0) / samples.length
      setAudioLevel(Math.min(1, average / 120))
      animationFrame.current = window.requestAnimationFrame(measure)
    }

    measure()
    return true
  }, [])

  const stopListening = useCallback(() => {
    recognition.current?.stop()
    recognition.current = null
    setIsListening(false)
    stopAudioMeter()
  }, [stopAudioMeter])

  const startListening = useCallback(async () => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setError('El reconocimiento de voz no es compatible con este navegador.')
      return
    }

    if (recognition.current) return

    setError(null)
    setTranscript('')

    try {
      const voiceRecognition = new Recognition()
      voiceRecognition.lang = 'es-PE'
      voiceRecognition.continuous = true
      voiceRecognition.interimResults = true
      voiceRecognition.onresult = (event) => {
        const text = Array.from(event.results).map((result) => result[0].transcript).join('')
        setTranscript(text)
      }
      voiceRecognition.onerror = (event) => {
        if (event.error !== 'aborted') setError(recognitionErrorMessage(event.error))
      }
      voiceRecognition.onend = () => {
        setIsListening(false)
        stopAudioMeter()
      }
      recognition.current = voiceRecognition
      voiceRecognition.start()
      setIsListening(true)
      // El dictado no depende del analizador: en algunos navegadores ambos
      // permisos se resuelven de forma distinta, así que la onda nunca debe
      // bloquear la conversación por voz.
      void startAudioMeter().catch(() => setAudioLevel(0))
    } catch {
      recognition.current = null
      setIsListening(false)
      setError('No fue posible iniciar el dictado. Revisa el permiso del micrófono.')
    }
  }, [startAudioMeter])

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
    stopAudioMeter()
    window.speechSynthesis?.cancel()
  }, [stopAudioMeter])

  return {
    audioLevel,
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
