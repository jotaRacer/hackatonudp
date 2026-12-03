import { useCallback, useEffect, useState } from 'react'
import type { Level } from '@hackaton/shared'
import { GamePlayer } from '../../game-runtime/GamePlayer'
import { fallbackGameHtml } from '../../game-runtime/templates'
import { LEVEL_KIND, starsFor } from './biomes'
import { StoryScene } from './StoryScene'

type GameLevel = Extract<Level, { kind: 'practice' | 'boss' }>

/** Niveles "Practica" y "Desafío": escena de historia → juego (iframe) → resultado. */
export function PracticePlayer({ level, loadHtml, companion, playerName, onExit, onComplete }: {
  level: GameLevel
  playerName?: string
  /** Descarga el HTML del juego (generado por el LLM). null = no hay → se usa la plantilla. */
  loadHtml?: () => Promise<string | null | undefined>
  companion: { name: string; emoji: string }
  onExit: () => void
  onComplete: (result: { stars: number; score: number; mistakes: number; timeMs: number }) => void
}) {
  const [phase, setPhase] = useState<'story' | 'play' | 'done'>('story')
  const [stars, setStars] = useState(0)
  const boss = level.kind === 'boss'
  // undefined = cargando · null = sin HTML (plantilla) · string = juego generado
  const [html, setHtml] = useState<string | null | undefined>(loadHtml ? undefined : null)
  useEffect(() => {
    if (!loadHtml) return
    let alive = true
    // Se descarga mientras el niño lee la historia, así el juego aparece al instante.
    loadHtml().then((h) => alive && setHtml(h ?? null)).catch(() => alive && setHtml(null))
    return () => { alive = false }
  }, [loadHtml])

  const finish = useCallback((e: { score: number; mistakes: number; timeMs: number }) => {
    const st = starsFor(e.score)
    setStars(st)
    onComplete({ stars: st, ...e })
    setTimeout(() => setPhase('done'), 1800) // deja ver la celebración del juego
  }, [onComplete])

  if (phase === 'story') {
    return (
      <StoryScene companion={companion} title={level.title} text={level.story}
        badge={<span className="text-7xl">{LEVEL_KIND[level.kind].icon}</span>}
        tone={boss ? 'from-rose-500 to-orange-400' : 'from-green-500 to-emerald-400'}
        action={boss ? '¡Acepto el desafío! 👑' : '¡A jugar! 🎮'} onClose={() => setPhase('play')} />
    )
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col gap-3 bg-sky-100 p-3 sm:p-4">
      <header className="flex items-center justify-between">
        <button onClick={onExit} className="rounded-2xl bg-white px-4 py-2 text-xl font-bold shadow">← Mapa</button>
        <span className={`rounded-2xl px-4 py-2 font-extrabold text-white shadow ${boss ? 'bg-rose-500' : 'bg-green-500'}`}>
          {LEVEL_KIND[level.kind].icon} {level.title}
        </span>
      </header>
      <div className="relative min-h-0 flex-1">
        {html === undefined ? (
          <div className="grid h-full place-items-center rounded-3xl bg-white text-2xl font-extrabold text-slate-500">Cargando juego… 🎲</div>
        ) : (
          <GamePlayer html={html ?? fallbackGameHtml(level.game, { companion, playerName, boss })} onComplete={finish} />
        )}
        {phase === 'done' && (
          <div className="absolute inset-0 grid place-items-center rounded-3xl bg-slate-900/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-5 rounded-[2rem] bg-white p-8 text-center shadow-2xl">
              <p className="text-6xl">{'⭐'.repeat(stars)}<span className="opacity-25">{'⭐'.repeat(3 - stars)}</span></p>
              <p className="text-3xl font-extrabold">{stars === 3 ? '¡Perfecto!' : stars === 2 ? '¡Muy bien!' : '¡Lo lograste!'}</p>
              <p className="text-lg text-slate-600">{companion.emoji} {companion.name}: {stars === 3 ? '¡Eres increíble!' : 'Cada vez te sale mejor. ¡Sigue así!'}</p>
              <button onClick={onExit} autoFocus
                className="w-full rounded-2xl bg-emerald-500 py-4 text-2xl font-extrabold text-white shadow-[0_6px_0_#059669] active:translate-y-1">
                Volver al mapa 🗺️
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
