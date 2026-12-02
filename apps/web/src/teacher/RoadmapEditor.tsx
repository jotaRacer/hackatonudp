import type { Roadmap } from '@hackaton/shared'
import type { GameSummary } from '../lib/api'
import { GAME_STATUS, GAME_TYPES } from '../lib/labels'

const MODULE_ICONS = ['🏝️', '🌲', '🏔️', '🌋', '🏰', '🌊']

interface Props {
  roadmap: Roadmap
  onChange?: (r: Roadmap) => void // sin onChange es solo lectura
  games?: GameSummary[]
}

export function RoadmapEditor({ roadmap, onChange, games }: Props) {
  const editable = !!onChange
  const update = (fn: (r: Roadmap) => void) => {
    const copy = structuredClone(roadmap)
    fn(copy)
    onChange?.(copy)
  }
  const move = <T,>(arr: T[], i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  const gameAt = (mi: number, li: number) => games?.find((g) => g.moduleIndex === mi && g.lessonIndex === li)
  let n = 0

  return (
    <div className="space-y-4">
      {roadmap.modules.map((m, mi) => (
        <section key={mi} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="text-3xl">{MODULE_ICONS[mi % MODULE_ICONS.length]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Módulo {mi + 1}</p>
              {editable ? (
                <input value={m.title} onChange={(e) => update((r) => { r.modules[mi].title = e.target.value })}
                  className="w-full rounded-lg bg-transparent text-lg font-extrabold outline-none focus:bg-white focus:ring-2 focus:ring-indigo-200" />
              ) : (
                <p className="text-lg font-extrabold">{m.title}</p>
              )}
              <p className="text-sm text-slate-500">{m.objective}</p>
            </div>
            {editable && roadmap.modules.length > 1 && (
              <button title="Quitar módulo" onClick={() => update((r) => { r.modules.splice(mi, 1) })}
                className="rounded-lg px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600">✕</button>
            )}
          </div>

          <ol className="mt-4 space-y-2">
            {m.lessons.map((l, li) => {
              n++
              const g = gameAt(mi, li)
              const type = GAME_TYPES[l.game.type]
              return (
                <li key={li} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-extrabold text-indigo-700">{n}</span>
                  <div className="min-w-0 flex-1">
                    {editable ? (
                      <input value={l.concept} onChange={(e) => update((r) => { r.modules[mi].lessons[li].concept = e.target.value })}
                        className="w-full rounded bg-transparent font-bold outline-none focus:bg-slate-50 focus:ring-2 focus:ring-indigo-200" />
                    ) : (
                      <p className="font-bold">{l.concept}</p>
                    )}
                    <p className="truncate text-sm text-slate-500">
                      {type.icon} {l.game.title} · {type.label} · {l.game.items.length} desafíos · ~{Math.round(l.game.durationSec / 60)} min
                    </p>
                  </div>
                  {g && <span title={g.status} className="text-xl">{GAME_STATUS[g.status]}</span>}
                  {editable && (
                    <div className="flex shrink-0 items-center gap-0.5 text-slate-400">
                      <button title="Subir" disabled={li === 0} onClick={() => update((r) => move(r.modules[mi].lessons, li, -1))} className="rounded px-1.5 hover:bg-slate-100 disabled:opacity-30">↑</button>
                      <button title="Bajar" disabled={li === m.lessons.length - 1} onClick={() => update((r) => move(r.modules[mi].lessons, li, 1))} className="rounded px-1.5 hover:bg-slate-100 disabled:opacity-30">↓</button>
                      {m.lessons.length > 1 && (
                        <button title="Quitar lección" onClick={() => update((r) => { r.modules[mi].lessons.splice(li, 1) })} className="rounded px-1.5 hover:bg-red-50 hover:text-red-600">✕</button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
