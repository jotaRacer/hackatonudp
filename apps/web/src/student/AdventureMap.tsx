import { Link, Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, session } from '../lib/api'

export default function AdventureMap() {
  const s = session.get()
  const course = useQuery({ queryKey: ['join', s?.joinCode], queryFn: () => api.join(s!.joinCode), enabled: !!s })
  const progress = useQuery({ queryKey: ['progress', s?.student.id], queryFn: () => api.studentProgress(s!.student.id), enabled: !!s })
  if (!s) return <Navigate to="/alumno" replace />
  if (!course.data || !progress.data) return <p className="p-6 text-2xl">Cargando tu mapa… 🗺️</p>

  const done = new Set(progress.data.map((p) => p.gameId))
  // Orden lineal: se desbloquea el siguiente juego al completar el anterior.
  const firstPending = course.data.games.findIndex((g) => !done.has(g.id))
  let n = -1

  return (
    <main className="min-h-full bg-gradient-to-b from-sky-100 to-green-100 p-6">
      <header className="max-w-2xl mx-auto flex justify-between items-center mb-6">
        <h1 className="text-3xl font-extrabold">¡Vamos, {s.student.name}! ⭐ {done.size}</h1>
        <button onClick={() => { session.clear(); location.href = '/alumno' }} className="text-slate-500">Salir</button>
      </header>
      <div className="max-w-2xl mx-auto space-y-10">
        {course.data.roadmap.modules.map((m, mi) => (
          <section key={mi} className="space-y-4">
            <h2 className="text-2xl font-bold text-center bg-white/70 rounded-2xl py-2">🏝️ {m.title}</h2>
            <div className="flex flex-col items-center gap-4">
              {m.lessons.map((l, li) => {
                const game = course.data.games.find((g) => g.moduleIndex === mi && g.lessonIndex === li)
                n++
                const isDone = game && done.has(game.id)
                const unlocked = firstPending === -1 || n <= firstPending
                const offset = n % 2 === 0 ? '-translate-x-16' : 'translate-x-16'
                const cls = `${offset} w-28 h-28 rounded-full grid place-items-center text-5xl shadow-lg transition`
                if (!game || !unlocked) return <div key={li} className={`${cls} bg-slate-300 opacity-60`}>🔒</div>
                return (
                  <Link key={li} to={`/alumno/juego/${game.id}`} title={l.concept}
                    className={`${cls} ${isDone ? 'bg-sun-400' : 'bg-white animate-bounce'} hover:scale-110`}>
                    {isDone ? '⭐' : '🎮'}
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
