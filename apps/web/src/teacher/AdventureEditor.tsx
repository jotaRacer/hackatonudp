import { useState } from 'react'
import type { Adventure, Level } from '@hackaton/shared'
import type { GameSummary } from '../lib/api'
import { GAME_STATUS, GAME_TYPES } from '../lib/labels'
import { BIOMES } from '../student/adventure/biomes'

const KIND = {
  lesson: { icon: '📖', label: 'Lección' },
  practice: { icon: '🎮', label: 'Juego' },
  boss: { icon: '👑', label: 'Desafío final' },
} as const

/**
 * Vista del profesor de una aventura generada por la IA. Con onChange permite
 * renombrar niveles y quitar juegos de práctica; con games muestra el estado de cada juego.
 */
export function AdventureEditor({ adventure, onChange, games }: {
  adventure: Adventure
  onChange?: (a: Adventure) => void
  games?: GameSummary[]
}) {
  const edit = (fn: (a: Adventure) => void) => {
    const copy = structuredClone(adventure)
    fn(copy)
    onChange?.(copy)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 p-5">
        <p className="text-lg font-extrabold">{adventure.companion.emoji} {adventure.title}</p>
        <p className="mt-1 text-sm text-slate-600">{adventure.intro}</p>
        <p className="mt-2 text-xs font-semibold text-slate-500">Compañero: {adventure.companion.emoji} {adventure.companion.name} · {adventure.stages.length} etapas · {adventure.stages.reduce((n, s) => n + s.levels.length, 0)} niveles</p>
      </div>

      {adventure.stages.map((stage, s) => (
        <div key={s} className="rounded-2xl border border-slate-200">
          <div className={`flex items-center justify-between gap-3 rounded-t-2xl px-4 py-3 ${BIOMES[stage.biome].banner} text-white`}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest opacity-80">Etapa {s + 1} · {stage.concept}</p>
              <p className="font-extrabold">{stage.title}</p>
            </div>
            <span className="text-2xl" title={stage.reward.name}>{stage.reward.emoji}</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {stage.levels.map((level, l) => (
              <LevelRow key={l} level={level} game={games?.find((g) => g.moduleIndex === s && g.lessonIndex === l)}
                onRename={onChange && ((title) => edit((a) => { a.stages[s].levels[l].title = title }))}
                onRemove={onChange && level.kind === 'practice' && stage.levels.filter((x) => x.kind === 'practice').length > 1
                  ? () => edit((a) => { a.stages[s].levels.splice(l, 1) }) : undefined} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function LevelRow({ level, game, onRename, onRemove }: {
  level: Level
  game?: GameSummary
  onRename?: (title: string) => void
  onRemove?: () => void
}) {
  const [open, setOpen] = useState(false)
  const kind = KIND[level.kind]
  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="text-xl" title={kind.label}>{kind.icon}</span>
        <div className="min-w-0 flex-1">
          {onRename ? (
            <input value={level.title} onChange={(e) => onRename(e.target.value)}
              className="w-full rounded-lg border border-transparent bg-transparent px-1 font-bold hover:border-slate-200 focus:border-indigo-400 focus:outline-none" />
          ) : <p className="font-bold">{level.title}</p>}
          <p className="px-1 text-xs text-slate-500">
            {kind.label}
            {level.kind === 'lesson' ? ` · ${level.slides.length} diapositivas` : ` · ${GAME_TYPES[level.game.type].icon} ${GAME_TYPES[level.game.type].label} · ${level.game.items.length} rondas`}
          </p>
        </div>
        {game && level.kind !== 'lesson' && <span title={game.error ?? game.status}>{GAME_STATUS[game.status]}</span>}
        <button onClick={() => setOpen(!open)} className="text-sm font-semibold text-indigo-600 hover:underline">{open ? 'Ocultar' : 'Ver'}</button>
        {onRemove && <button onClick={onRemove} title="Quitar juego" className="text-slate-400 hover:text-red-600">✕</button>}
      </div>
      {open && (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
          <p className="italic text-slate-600">“{level.story}”</p>
          {level.kind === 'lesson' ? (
            <>
              {level.slides.map((sl, i) => (
                <p key={i}><b>{sl.title}:</b> {sl.text} <span className="whitespace-nowrap">{sl.visual}</span></p>
              ))}
              <p className="border-t border-slate-200 pt-2"><b>Comprobación:</b> {level.check.question} → <b>{level.check.answer}</b> <span className="text-slate-400">({level.check.options.join(' · ')})</span></p>
            </>
          ) : (
            <>
              <p><b>Instrucción:</b> {level.game.instructions}</p>
              {level.game.scene && <p><b>Escena:</b> {level.game.scene}</p>}
              <ol className="list-decimal space-y-0.5 pl-5">
                {level.game.items.map((it, i) => (
                  <li key={i}>{it.prompt} → <b>{it.answer}</b>{it.options.length > 0 && <span className="text-slate-400"> ({it.options.join(' · ')})</span>}</li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
    </li>
  )
}
