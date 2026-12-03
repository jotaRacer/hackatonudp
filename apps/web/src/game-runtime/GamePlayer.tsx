import { useEffect, useMemo, useRef } from 'react'
import { GameEventSchema, type GameEvent } from '@hackaton/shared'

interface Props {
  html: string
  onEvent?: (e: GameEvent) => void
  onComplete: (e: Extract<GameEvent, { type: 'game:complete' }>) => void
}

/**
 * Política de seguridad inyectada en todo juego: solo puede usar su propio CSS/JS inline e imágenes data:.
 * Sin red (ni fetch, ni scripts, ni imágenes externas): un juego generado por el LLM no puede sacar ni traer datos.
 */
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:">`

export function withSandboxPolicy(html: string) {
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${CSP}`) : `${CSP}${html}`
}

/**
 * Ejecuta un juego HTML en un iframe aislado: sandbox="allow-scripts" SIN allow-same-origin,
 * así el juego no puede leer cookies, storage ni el DOM de la app. Solo habla por postMessage.
 */
export function GamePlayer({ html, onEvent, onComplete }: Props) {
  const ref = useRef<HTMLIFrameElement>(null)
  const done = useRef(false)
  const srcDoc = useMemo(() => withSandboxPolicy(html), [html])

  useEffect(() => {
    done.current = false
    const handler = (msg: MessageEvent) => {
      if (msg.source !== ref.current?.contentWindow) return
      const parsed = GameEventSchema.safeParse(msg.data)
      if (!parsed.success) return
      onEvent?.(parsed.data)
      if (parsed.data.type === 'game:complete' && !done.current) {
        done.current = true
        onComplete(parsed.data)
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [srcDoc, onEvent, onComplete])

  return (
    <iframe
      ref={ref}
      title="Juego"
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      className="h-full w-full rounded-3xl border-0 bg-white shadow-lg"
    />
  )
}
