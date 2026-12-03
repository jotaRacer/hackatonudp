import { useEffect, useMemo, useState } from 'react'
import type { Level } from '@hackaton/shared'
import { speak, stopSpeaking } from './speech'

type Lesson = Extract<Level, { kind: 'lesson' }>

/** Nivel "Aprende": diapositivas narradas por el compañero + una pregunta para comprobar. */
export function LessonPlayer({ level, companion, onExit, onComplete }: {
  level: Lesson
  companion: { name: string; emoji: string }
  onExit: () => void
  onComplete: (stars: number) => void
}) {
  const total = level.slides.length + 1 // + pregunta final
  const [i, setI] = useState(0)
  const slide = level.slides[i]
  const onCheck = i === level.slides.length

  useEffect(() => {
    speak(onCheck ? level.check.question : `${slide.title}. ${slide.text}`)
    return stopSpeaking
  }, [i, onCheck, level, slide])

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-gradient-to-b from-sky-100 to-indigo-100">
      <header className="flex items-center gap-3 p-4">
        <button onClick={onExit} aria-label="Volver al mapa" className="rounded-2xl bg-white px-4 py-2 text-xl font-bold shadow">✕</button>
        <div className="flex flex-1 gap-1.5">
          {Array.from({ length: total }, (_, k) => (
            <span key={k} className={`h-3 flex-1 rounded-full transition ${k <= i ? 'bg-indigo-500' : 'bg-white'}`} />
          ))}
        </div>
        <span className="rounded-2xl bg-white px-3 py-2 text-sm font-extrabold text-indigo-600 shadow">📖 Aprende</span>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-4">
        {onCheck ? (
          <CheckStep check={level.check} companion={companion} onDone={onComplete} />
        ) : (
          <>
            <div className="rounded-[2rem] bg-white p-8 text-center shadow-xl">
              <p className="text-sm font-extrabold uppercase tracking-widest text-indigo-400">{level.title}</p>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-800 sm:text-4xl">{slide.title}</h2>
              <p className="my-8 break-words text-5xl font-extrabold leading-tight tracking-wide sm:text-6xl">{slide.visual}</p>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-6xl">{companion.emoji}</span>
              <div className="relative flex-1 rounded-3xl rounded-bl-md bg-white p-5 text-xl leading-relaxed shadow-lg">
                <span className="mb-1 block text-sm font-extrabold text-indigo-600">{companion.name}</span>
                {slide.text}
              </div>
            </div>
          </>
        )}
      </main>

      {!onCheck && (
        <footer className="mx-auto flex w-full max-w-2xl gap-3 p-4">
          <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Anterior"
            className="rounded-2xl bg-white px-5 text-2xl shadow disabled:opacity-30">⬅️</button>
          <button onClick={() => speak(`${slide.title}. ${slide.text}`)} aria-label="Escuchar" className="rounded-2xl bg-white px-5 text-2xl shadow">🔊</button>
          <button onClick={() => setI(i + 1)} autoFocus
            className="flex-1 rounded-2xl bg-indigo-500 py-4 text-2xl font-extrabold text-white shadow-[0_6px_0_#4338ca] transition active:translate-y-1 active:shadow-none">
            {i === level.slides.length - 1 ? '¿Lo entendiste? ➡️' : 'Siguiente ➡️'}
          </button>
        </footer>
      )}
    </div>
  )
}

function CheckStep({ check, companion, onDone }: { check: Lesson['check']; companion: { name: string; emoji: string }; onDone: (stars: number) => void }) {
  const options = useMemo(() => [...check.options].sort(() => Math.random() - 0.5), [check])
  const [wrong, setWrong] = useState<string[]>([])
  const [right, setRight] = useState(false)

  const pick = (o: string) => {
    if (right || wrong.includes(o)) return
    if (o === check.answer) { setRight(true); speak(`¡Muy bien! ${check.explanation}`) }
    else { setWrong([...wrong, o]); speak(wrong.length ? check.explanation : 'Casi. ¡Inténtalo otra vez!') }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] bg-white p-8 text-center shadow-xl">
        <p className="text-sm font-extrabold uppercase tracking-widest text-indigo-400">¿Lo entendiste?</p>
        <h2 className="mt-2 text-3xl font-extrabold leading-snug sm:text-4xl">{check.question}</h2>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {options.map((o) => (
          <button key={o} onClick={() => pick(o)}
            className={`rounded-3xl py-6 text-4xl font-extrabold shadow-[0_6px_0_#cbd5e1] transition active:translate-y-1
              ${right && o === check.answer ? 'bg-emerald-300' : wrong.includes(o) ? 'bg-rose-200 opacity-60' : 'bg-white'}`}>
            {o}
          </button>
        ))}
      </div>
      {(right || wrong.length > 0) && (
        <div className="flex items-end gap-3">
          <span className="text-5xl">{companion.emoji}</span>
          <div className="flex-1 rounded-3xl rounded-bl-md bg-white p-4 text-lg shadow">
            {right ? `¡Muy bien! ${check.explanation}` : wrong.length > 1 ? `Pista: ${check.explanation}` : 'Casi… ¡inténtalo otra vez! 💪'}
          </div>
        </div>
      )}
      {right && (
        <button onClick={() => onDone(wrong.length === 0 ? 3 : wrong.length === 1 ? 2 : 1)} autoFocus
          className="w-full animate-pulse rounded-2xl bg-emerald-500 py-4 text-2xl font-extrabold text-white shadow-[0_6px_0_#059669]">
          ¡A practicar! 🎮
        </button>
      )}
    </div>
  )
}
