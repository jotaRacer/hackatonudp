import { useEffect, useRef } from 'react'
import type { Adventure } from '@hackaton/shared'
import { BIOMES, LEVEL_KIND } from './biomes'
import { currentLevel, isUnlocked, levelKey, stageDone, type Stars } from './progress'

const STEP = 132 // px entre niveles
const TOP = 150 // espacio para el cartel de la etapa
const XS = [50, 76, 50, 24] // zig-zag horizontal (%)

interface Props {
  adventure: Adventure
  stars: Stars
  avatar: string
  onOpenLevel: (s: number, l: number) => void
  onOpenStage: (s: number) => void
}

/** Mapa de aventura vertical: cada etapa es un mundo con su camino de niveles. */
export function WorldMap({ adventure, stars, avatar, onOpenLevel, onOpenStage }: Props) {
  const cur = currentLevel(adventure, stars)
  const heroRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [cur?.key])

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-[2rem] shadow-xl ring-4 ring-white/70">
      {adventure.stages.map((stage, s) => {
        const theme = BIOMES[stage.biome]
        const locked = !isUnlocked(adventure, stars, s, 0)
        const done = stageDone(adventure, stars, s)
        const height = TOP + stage.levels.length * STEP + 30
        const pts = stage.levels.map((_, l) => ({ x: XS[l % XS.length], y: TOP + l * STEP + 48 }))
        const d = pts.map((p, i) => {
          if (i === 0) return `M ${p.x} ${p.y}`
          const prev = pts[i - 1]
          const my = (prev.y + p.y) / 2
          return `C ${prev.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`
        }).join(' ')
        const earned = stage.levels.reduce((n, _, l) => n + (stars[levelKey(s, l)] ?? 0), 0)

        return (
          <section key={s} className={`relative bg-gradient-to-b ${theme.bg}`} style={{ height }}>
            {/* decoración del bioma */}
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} aria-hidden className="pointer-events-none absolute select-none text-3xl opacity-70"
                style={{ left: `${[6, 88, 12, 84, 4, 90, 40][i]}%`, top: `${((i * 137 + s * 59) % 82) + 12}%` }}>
                {theme.deco[(i + s) % theme.deco.length]}
              </span>
            ))}

            {/* cartel de la etapa */}
            <button onClick={() => onOpenStage(s)} disabled={locked}
              className={`absolute inset-x-6 top-5 z-10 rounded-2xl ${theme.banner} px-4 py-3 text-left text-white shadow-lg transition hover:brightness-110 disabled:cursor-default`}>
              <p className="text-xs font-extrabold uppercase tracking-widest opacity-80">Etapa {s + 1} · {stage.concept}</p>
              <p className="flex items-center justify-between text-xl font-extrabold">
                <span>{stage.title}</span>
                <span className="text-base">{done ? stage.reward.emoji : '⭐'} {earned}/{stage.levels.length * 3}</span>
              </p>
            </button>

            {/* camino */}
            <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
              <path d={d} fill="none" stroke="white" strokeOpacity={0.6} strokeWidth={22} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" stroke={theme.path} strokeOpacity={0.55} strokeWidth={6} strokeDasharray="2 14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>

            {/* niveles */}
            {stage.levels.map((lv, l) => {
              const key = levelKey(s, l)
              const st = stars[key] ?? 0
              const unlocked = isUnlocked(adventure, stars, s, l)
              const isCur = cur?.key === key
              const kind = LEVEL_KIND[lv.kind]
              const size = lv.kind === 'boss' ? 'size-24 text-5xl' : 'size-20 text-4xl'
              return (
                <div key={l} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${pts[l].x}%`, top: pts[l].y }}>
                  {isCur && (
                    <div ref={heroRef} className="absolute -top-16 left-1/2 -translate-x-1/2 animate-bounce text-5xl drop-shadow-lg" aria-label="Tú estás aquí">
                      {avatar}
                    </div>
                  )}
                  <button onClick={() => unlocked && onOpenLevel(s, l)} disabled={!unlocked}
                    aria-label={`${kind.label}: ${lv.title}${unlocked ? '' : ' (bloqueado)'}`}
                    className={`grid ${size} place-items-center rounded-full border-4 border-white transition
                      ${!unlocked ? 'bg-slate-300/90 text-3xl grayscale' : st ? `bg-amber-300 ${kind.ring}` : `${kind.bg} ${kind.ring}`}
                      ${isCur ? 'scale-110 ring-8 ring-white/80' : ''} ${unlocked ? 'hover:scale-110 active:translate-y-1' : ''}`}>
                    {unlocked ? kind.icon : '🔒'}
                  </button>
                  <div className="absolute left-1/2 top-full mt-2 w-36 -translate-x-1/2 text-center">
                    {st > 0 && <p className="text-sm leading-none">{'⭐'.repeat(st)}{'☆'.repeat(3 - st)}</p>}
                    <p className={`mt-0.5 rounded-full px-2 py-0.5 text-xs font-extrabold ${unlocked ? 'bg-white/85 text-slate-700' : 'text-slate-500/70'}`}>
                      {unlocked ? lv.title : kind.label}
                    </p>
                  </div>
                </div>
              )
            })}

            {/* niebla sobre etapas bloqueadas */}
            {locked && (
              <div className="absolute inset-0 z-20 grid place-items-center bg-white/45 backdrop-blur-[3px]">
                <div className="rounded-2xl bg-white/90 px-5 py-3 text-center shadow">
                  <p className="text-3xl">☁️🔒☁️</p>
                  <p className="font-extrabold text-slate-600">Termina la etapa {s} para llegar aquí</p>
                </div>
              </div>
            )}
          </section>
        )
      })}
      <div className="bg-gradient-to-b from-amber-100 to-amber-200 p-6 text-center">
        <p className="text-4xl">🏁</p>
        <p className="font-extrabold text-amber-900">{cur ? '¡La meta te espera!' : '¡Aventura completada!'}</p>
      </div>
    </div>
  )
}
