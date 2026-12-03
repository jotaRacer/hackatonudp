import { useState } from 'react'
import type { Adventure } from '@hackaton/shared'
import { WorldMap } from './WorldMap'
import { StoryScene } from './StoryScene'
import { LessonPlayer } from './LessonPlayer'
import { PracticePlayer } from './PracticePlayer'
import { levelKey, stageDone, type Stars } from './progress'

export interface LevelResult { stars: number; score: number; mistakes: number; timeMs: number }

type Scene =
  | { type: 'map' }
  | { type: 'intro' }
  | { type: 'stage'; s: number; then?: { s: number; l: number } }
  | { type: 'level'; s: number; l: number }
  | { type: 'reward'; s: number }
  | { type: 'ending' }

interface Props {
  adventure: Adventure
  stars: Stars
  student: { name: string; avatar: string }
  onLevelComplete: (s: number, l: number, result: LevelResult) => void
  /** Descarga el HTML del juego de un nivel (desde la API). Sin esto, todos usan la plantilla. */
  loadGame?: (s: number, l: number) => Promise<string | null | undefined>
  headerRight?: React.ReactNode
  topSlot?: React.ReactNode
}

/** Vista completa del alumno: mapa + escenas de historia + niveles. Agnóstica de dónde viene el progreso. */
export function AdventureView({ adventure, stars, student, onLevelComplete, loadGame, headerRight, topSlot }: Props) {
  const fresh = Object.keys(stars).length === 0
  const [scene, setScene] = useState<Scene>(fresh ? { type: 'intro' } : { type: 'map' })
  const [pendingReward, setPendingReward] = useState<number | null>(null) // etapa recién terminada
  const { companion } = adventure
  const total = Object.values(stars).reduce((a, b) => a + b, 0)
  const rewards = adventure.stages.filter((_, s) => stageDone(adventure, stars, s)).map((st) => st.reward)

  const openLevel = (s: number, l: number) => {
    const stageStarted = adventure.stages[s].levels.some((_, k) => stars[levelKey(s, k)])
    setScene(l === 0 && !stageStarted ? { type: 'stage', s, then: { s, l } } : { type: 'level', s, l })
  }

  const complete = (s: number, l: number, r: LevelResult) => {
    const next = { ...stars, [levelKey(s, l)]: Math.max(stars[levelKey(s, l)] ?? 0, r.stars) }
    onLevelComplete(s, l, r)
    if (stageDone(adventure, next, s) && !stageDone(adventure, stars, s)) setPendingReward(s)
  }
  const backToMap = () => {
    if (pendingReward !== null) { setScene({ type: 'reward', s: pendingReward }); setPendingReward(null) }
    else setScene({ type: 'map' })
  }

  return (
    <main className="min-h-full bg-gradient-to-b from-sky-300 via-sky-200 to-sky-100 pb-16">
      <header className="sticky top-0 z-30 mx-auto flex max-w-md items-center justify-between gap-2 p-3">
        <div className="flex items-center gap-2 rounded-2xl bg-white/90 py-1.5 pl-1.5 pr-4 shadow backdrop-blur">
          <span className="grid size-11 place-items-center rounded-xl bg-sky-100 text-3xl">{student.avatar}</span>
          <span className="text-lg font-extrabold">{student.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {rewards.length > 0 && <span className="rounded-2xl bg-white/90 px-3 py-2 text-xl shadow" title="Premios">{rewards.map((r) => r.emoji).join('')}</span>}
          <span className="rounded-2xl bg-white/90 px-3 py-2 text-lg font-extrabold shadow">⭐ {total}</span>
          {headerRight}
        </div>
      </header>

      {topSlot}
      <div className="mx-auto mb-5 max-w-md px-4 text-center">
        <button onClick={() => setScene({ type: 'intro' })} className="rounded-2xl bg-white/70 px-4 py-2 text-xl font-extrabold text-slate-700 shadow-sm">
          {companion.emoji} {adventure.title}
        </button>
      </div>

      <div className="px-3">
        <WorldMap adventure={adventure} stars={stars} avatar={student.avatar} onOpenLevel={openLevel}
          onOpenStage={(s) => setScene({ type: 'stage', s })} />
      </div>

      {scene.type === 'intro' && (
        <StoryScene companion={companion} title={adventure.title} text={adventure.intro}
          action={fresh ? '¡Empecemos la aventura! 🚀' : '¡Seguir! 🗺️'} onClose={() => setScene({ type: 'map' })} />
      )}

      {scene.type === 'stage' && (
        <StoryScene companion={companion} title={`Etapa ${scene.s + 1}: ${adventure.stages[scene.s].title}`}
          text={adventure.stages[scene.s].intro} tone="from-amber-500 to-orange-400"
          action={scene.then ? '¡Vamos! ➡️' : 'Cerrar'}
          onClose={() => setScene(scene.then ? { type: 'level', ...scene.then } : { type: 'map' })} />
      )}

      {scene.type === 'level' && (() => {
        const { s, l } = scene
        const level = adventure.stages[s].levels[l]
        if (level.kind === 'lesson') {
          return (
            <LessonPlayer level={level} companion={companion} onExit={backToMap}
              onComplete={(st) => {
                complete(s, l, { stars: st, score: [0, 40, 70, 100][st], mistakes: 3 - st, timeMs: 0 })
                // la lección lleva directo al primer juego de práctica
                const nextIsGame = adventure.stages[s].levels[l + 1]
                setScene(nextIsGame ? { type: 'level', s, l: l + 1 } : { type: 'map' })
              }} />
          )
        }
        return (
          <PracticePlayer key={`${s}-${l}`} level={level} loadHtml={loadGame ? () => loadGame(s, l) : undefined} companion={companion} playerName={student.name}
            onExit={backToMap} onComplete={(r) => complete(s, l, r)} />
        )
      })()}

      {scene.type === 'reward' && (() => {
        const stage = adventure.stages[scene.s]
        const last = scene.s === adventure.stages.length - 1
        return (
          <StoryScene companion={companion} title={`¡Ganaste: ${stage.reward.name}!`} text={stage.outro}
            badge={<span className="inline-block animate-bounce text-8xl">{stage.reward.emoji}</span>}
            tone="from-amber-400 to-yellow-300" action={last ? '¡Ver el final! 🏁' : 'Siguiente etapa ➡️'}
            onClose={() => setScene(last ? { type: 'ending' } : { type: 'map' })} />
        )
      })()}

      {scene.type === 'ending' && (
        <StoryScene companion={companion} title="¡Aventura completada! 🏆" text={adventure.ending}
          badge={<span className="text-7xl">{adventure.stages.map((s) => s.reward.emoji).join('')}</span>}
          tone="from-fuchsia-500 to-indigo-500" action="Volver al mapa" onClose={() => setScene({ type: 'map' })} />
      )}
    </main>
  )
}
