import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, DEMO_CODE, studentSession, type StudentHome as THome } from '../lib/api'
import { StudentAdventure } from './StudentAdventure'
import { SUBJECTS } from '../lib/labels'

const MODULE_ICONS = ['🏝️', '🌲', '🏔️', '🌋', '🏰', '🌊']

export default function StudentHome() {
  const code = studentSession.get()
  const navigate = useNavigate()
  const home = useQuery({ queryKey: ['home', code], queryFn: () => api.access(code!), enabled: !!code, staleTime: 30_000 })
  const [tab, setTab] = useState(0)
  const [version, setVersion] = useState(0)
  const qc = useQueryClient()
  if (!code) return <Navigate to="/alumno" replace />
  if (home.error) { studentSession.clear(); return <Navigate to="/alumno" replace /> }
  if (!home.data) return <p className="p-8 text-2xl">Cargando tu mapa… 🗺️</p>

  const { student, plans, progress } = home.data
  const done = new Set(progress.map((p) => p.gameId))
  const best = (gid: string) => Math.max(0, ...progress.filter((p) => p.gameId === gid).map((p) => p.score))
  const stars = plans.flatMap((p) => p.games).reduce((n, g) => n + (done.has(g.id) ? (best(g.id) >= 80 ? 3 : best(g.id) >= 50 ? 2 : 1) : 0), 0)
  const plan = plans[Math.min(tab, plans.length - 1)]
  const logout = () => { studentSession.clear(); navigate('/alumno') }

  // Formato aventura (nuevo): mapa por etapas y niveles
  if (plan?.adventure) {
    const tabs = plans.length > 1 && (
      <div className="mx-auto mb-4 flex max-w-md gap-2 px-4">
        {plans.map((p, i) => (
          <button key={p.id} onClick={() => setTab(i)}
            className={`flex-1 rounded-2xl py-2.5 text-lg font-extrabold transition ${i === tab ? 'bg-white shadow-lg' : 'bg-white/40 text-slate-500'}`}>
            {SUBJECTS[p.subject].icon} {SUBJECTS[p.subject].label}
          </button>
        ))}
      </div>
    )
    const isDemo = code === DEMO_CODE
    return (
      <StudentAdventure key={`${plan.id}-${version}`} code={code} adventure={plan.adventure} games={plan.games}
        progress={progress} student={student} topSlot={tabs}
        headerRight={
          <>
            {isDemo && (
              <button title="Reiniciar demo" className="rounded-2xl bg-white/90 px-3 py-2 text-sm font-bold text-slate-500 shadow"
                onClick={async () => { await api.demoReset(); await qc.invalidateQueries({ queryKey: ['home', code] }); setVersion((v) => v + 1) }}>↺</button>
            )}
            <button onClick={logout} title="Salir" className="rounded-2xl bg-white/90 px-3 py-2 text-sm font-bold text-slate-500 shadow">Salir</button>
          </>
        } />
    )
  }

  return (
    <main className="min-h-full bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 pb-16">
      <header className="mx-auto flex max-w-3xl items-center justify-between p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-14 place-items-center rounded-2xl bg-white text-4xl shadow">{student.avatar}</span>
          <h1 className="text-2xl font-extrabold sm:text-3xl">¡Hola, {student.name}!</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-2xl bg-white px-4 py-2 text-xl font-extrabold shadow">⭐ {stars}</span>
          <button onClick={logout} className="text-sm font-semibold text-slate-500">Salir</button>
        </div>
      </header>

      {plans.length === 0 ? (
        <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center text-xl shadow">Tu profe está preparando tus juegos. ¡Vuelve pronto! 🎨</div>
      ) : (
        <>
          {plans.length > 1 && (
            <div className="mx-auto mb-6 flex max-w-md gap-2 px-4">
              {plans.map((p, i) => (
                <button key={p.id} onClick={() => setTab(i)}
                  className={`flex-1 rounded-2xl py-3 text-xl font-extrabold transition ${i === tab ? 'bg-white shadow-lg' : 'bg-white/40 text-slate-500'}`}>
                  {SUBJECTS[p.subject].icon} {SUBJECTS[p.subject].label}
                </button>
              ))}
            </div>
          )}
          {plan.roadmap && <PlanMap plan={{ ...plan, roadmap: plan.roadmap }} done={done} best={best} />}
        </>
      )}
    </main>
  )
}

/** Mapa del formato anterior (roadmap de módulos/lecciones), para rutas creadas antes de la aventura. */
function PlanMap({ plan, done, best }: {
  plan: THome['plans'][number] & { roadmap: NonNullable<THome['plans'][number]['roadmap']> }
  done: Set<string>
  best: (gid: string) => number
}) {
  // Orden lineal: se desbloquea el siguiente al completar el anterior.
  const firstPending = plan.games.findIndex((g) => !done.has(g.id))
  let n = -1
  return (
    <div className="mx-auto max-w-xl space-y-10 px-4">
      {plan.roadmap.modules.map((m, mi) => (
        <section key={mi} className="space-y-5">
          <h2 className="mx-auto w-fit rounded-full bg-white/80 px-6 py-2 text-center text-xl font-extrabold shadow-sm">
            {MODULE_ICONS[mi % MODULE_ICONS.length]} {m.title}
          </h2>
          <div className="flex flex-col items-center gap-5">
            {m.lessons.map((l, li) => {
              n++
              const g = plan.games.find((x) => x.moduleIndex === mi && x.lessonIndex === li)
              const isDone = !!g && done.has(g.id)
              const isNext = n === firstPending
              const unlocked = firstPending === -1 || n <= firstPending
              const offset = ['', 'translate-x-20', '', '-translate-x-20'][n % 4]
              const base = `${offset} relative grid size-24 place-items-center rounded-full text-4xl transition sm:size-28`
              if (!g || !unlocked) return <div key={li} className={`${base} bg-slate-300/70 text-3xl shadow-inner`}>🔒</div>
              return (
                <Link key={li} to={`/alumno/juego/${g.id}`} aria-label={l.concept}
                  className={`${base} ${isDone ? 'bg-amber-300 shadow-[0_6px_0_#d97706]' : 'bg-white shadow-[0_6px_0_#94a3b8]'} ${isNext ? 'ring-8 ring-emerald-300 animate-bounce' : ''} hover:scale-110`}>
                  {isDone ? '⭐' : '🎮'}
                  {isDone && (
                    <span className="absolute -bottom-3 rounded-full bg-white px-2 text-sm shadow">
                      {'⭐'.repeat(best(g.id) >= 80 ? 3 : best(g.id) >= 50 ? 2 : 1)}
                    </span>
                  )}
                  {isNext && <span className="absolute -top-9 whitespace-nowrap rounded-full bg-emerald-500 px-3 py-1 text-sm font-extrabold text-white">¡Juega aquí!</span>}
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
