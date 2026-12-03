/** Lectura en voz alta (Web Speech API). Silenciosa si el navegador no la soporta. */
export function speak(text: string) {
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, ''))
    u.lang = 'es-CL'
    u.rate = 0.92
    speechSynthesis.speak(u)
  } catch { /* sin voz */ }
}
export function stopSpeaking() {
  try { speechSynthesis.cancel() } catch { /* sin voz */ }
}
