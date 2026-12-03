import { useEffect, type ReactNode } from 'react'
import { speak, stopSpeaking } from './speech'

/** Escena de historia a pantalla completa: el compañero cuenta un capítulo. */
export function StoryScene({ companion, title, text, badge, action, onClose, tone = 'from-indigo-500 to-sky-500' }: {
  companion: { name: string; emoji: string }
  title: string
  text: string
  badge?: ReactNode
  action: string
  onClose: () => void
  tone?: string
}) {
  useEffect(() => { speak(text); return stopSpeaking }, [text])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" role="dialog" aria-modal>
      <div className="w-full max-w-lg overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className={`bg-gradient-to-br ${tone} px-6 py-8 text-center text-white`}>
          {badge ?? <span className="inline-block animate-bounce text-7xl">{companion.emoji}</span>}
          <h2 className="mt-3 text-3xl font-extrabold">{title}</h2>
        </div>
        <div className="space-y-6 p-6">
          <div className="relative rounded-2xl bg-slate-100 p-5 text-xl leading-relaxed text-slate-800">
            <span className="mb-1 block text-sm font-extrabold text-indigo-600">{companion.emoji} {companion.name} dice:</span>
            {text}
          </div>
          <div className="flex gap-3">
            <button onClick={() => speak(text)} aria-label="Escuchar otra vez" className="rounded-2xl bg-slate-100 px-5 text-2xl">🔊</button>
            <button onClick={onClose} autoFocus
              className="flex-1 rounded-2xl bg-emerald-500 py-4 text-2xl font-extrabold text-white shadow-[0_6px_0_#059669] transition active:translate-y-1 active:shadow-none">
              {action}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
