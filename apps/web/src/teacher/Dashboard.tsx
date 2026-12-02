import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, type StudentCard } from '../lib/api'
import { PLAN_STATUS, SUBJECTS } from '../lib/labels'
import { AccessCode, Badge, Card, ProgressBar } from '../ui'
import { TeacherLayout } from './TeacherLayout'

export default function Dashboard() {
  const students = useQuery({
    queryKey: ['students'],
    queryFn: api.listStudents,
    refetchInterval: (q) => (q.state.data?.some((s) => s.plans.some((p) => p.status === 'GENERATING')) ? 3000 : false),
  })

  return (
    <TeacherLayout
      title="Mis alumnos"
      actions={<Link to="/profesor/alumnos/nuevo" className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700">+ Nuevo alumno</Link>}
    >
      {students.isLoading && <p className="text-slate-500">Cargando…</p>}
      {students.data?.length === 0 && <EmptyState />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {students.data?.map((s) => <StudentTile key={s.id} s={s} />)}
      </div>
    </TeacherLayout>
  )
}

function StudentTile({ s }: { s: StudentCard }) {
  const pct = s.totalGames ? Math.round((s.doneGames / s.totalGames) * 100) : 0
  return (
    <Link to={`/profesor/alumnos/${s.id}`} className="group">
      <Card className="h-full space-y-4 p-5 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-2xl">{s.avatar}</span>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold text-slate-900">{s.name}</p>
            <p className="text-sm text-slate-500">{s.grade}° básico</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {s.plans.length === 0 && <Badge className="bg-slate-100 text-slate-500">Sin rutas aún</Badge>}
          {s.plans.map((p) => (
            <Badge key={p.id} className={SUBJECTS[p.subject].color}>
              {SUBJECTS[p.subject].icon} {SUBJECTS[p.subject].label}
              {p.status !== 'PUBLISHED' && <span className="opacity-70">· {PLAN_STATUS[p.status].label}</span>}
            </Badge>
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-slate-500">
            <span>Avance</span>
            <span>{s.doneGames}/{s.totalGames} juegos</span>
          </div>
          <ProgressBar value={pct} />
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-400">Código</span>
          <AccessCode code={s.accessCode} />
        </div>
      </Card>
    </Link>
  )
}

function EmptyState() {
  return (
    <Card className="grid place-items-center gap-4 p-12 text-center">
      <span className="text-5xl">🧒</span>
      <div>
        <p className="text-lg font-extrabold">Aún no tienes alumnos</p>
        <p className="text-slate-500">Crea uno, sube el material y la IA armará su ruta de juegos.</p>
      </div>
      <Link to="/profesor/alumnos/nuevo" className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Crear mi primer alumno</Link>
    </Card>
  )
}
