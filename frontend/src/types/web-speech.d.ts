interface AppSpeechRecognitionAlternative {
  transcript: string
}

interface AppSpeechRecognitionResult {
  0: AppSpeechRecognitionAlternative
  isFinal: boolean
}

interface AppSpeechRecognitionEvent extends Event {
  resultIndex: number
  results: ArrayLike<AppSpeechRecognitionResult>
}

interface AppSpeechRecognitionErrorEvent extends Event {
  error: 'aborted' | 'audio-capture' | 'network' | 'no-speech' | 'not-allowed' | 'service-not-allowed' | string
}

interface AppSpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  onend: (() => void) | null
  onerror: ((event: AppSpeechRecognitionErrorEvent) => void) | null
  onresult: ((event: AppSpeechRecognitionEvent) => void) | null
  start: () => void
  stop: () => void
}

interface AppSpeechRecognitionConstructor {
  new (): AppSpeechRecognition
}

interface Window {
  SpeechRecognition?: AppSpeechRecognitionConstructor
  webkitSpeechRecognition?: AppSpeechRecognitionConstructor
}
