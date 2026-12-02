import { useEffect, useRef } from 'react'
import { GameEventSchema, type GameEvent } from '@hackaton/shared'

interface Props {
  html: string
  onEvent?: (e: GameEvent) => void
  onComplete: (e: Extract<GameEvent, { type: 'game:complete' }>) => void
}

/**
 * Ejecuta un juego en un iframe aislado: sandbox="allow-scripts" SIN allow-same-origin,
 * así el juego no puede leer cookies, storage ni el DOM de la app. Solo habla por postMessage.
 */
export function GamePlayer({ html, onEvent, onComplete }: Props) {
  const ref = useRef<HTMLIFrameElement>(null)
  const done = useRef(false)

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
  }, [html, onEvent, onComplete])

  return (
    <iframe
      ref={ref}
      title="Juego"
      sandbox="allow-scripts"
      srcDoc={html}
      className="w-full h-full border-0 rounded-3xl bg-white shadow-lg"
    />
  )
}
