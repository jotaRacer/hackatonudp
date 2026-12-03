import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SUPPORT_LABELS, type StudentInput } from '@hackaton/shared'
import { api, type StudentDetail as TStudent } from '../lib/api'
import { PLAN_STATUS, SUBJECTS } from '../lib/labels'
import { AccessCode, Badge, Button, Card, ProgressBar } from '../ui'
import { TeacherLayout } from './TeacherLayout'
import { StudentForm } from './StudentForm'
import { RoadmapEditor } from './RoadmapEditor'
import { AdventureEditor } from './AdventureEditor'

type Tab = 'rutas' | 'progreso' | 'ajustes'

export default function StudentDetail() {
  const { id = '' } = useParams()
  const [tab, setTab] = useState<Tab>('rutas')
  const student = useQuery({
    queryKey: ['student', id],
    queryFn: () => api.getStudent(id),
    refetchInterval: (q) => (q.state.data?.plans.some((p) => p.status === 'GENERATING') ? 3000 : false),
  })
  if (student.isLoading) return <TeacherLayout><p className="text-slate-500">Cargando…</p></TeacherLayout>
  if (!student.data) return <TeacherLayout><p>Alumno no encontrado.</p></TeacherLayout>
  const s = student.data

  return (
    <TeacherLayout back={{ to: '/profesor', label: 'Mis alumnos' }}>
      <Card className="flex flex-wrap items-center gap-5 p-6">
        <span className="grid size-16 place-items-center rounded-2xl bg-indigo-50 text-4xl">{s.avatar}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold">{s.name}</h1>
          <p className="text-slate-500">{s.grade}° básico · {s.supports.map((x) => SUPPORT_LABELS[x]).join(' · ') || 'Sin apoyos marcados'}</p>
        </div>
        <div className="text-right">
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">Código de acceso</p>
          <AccessCode code={s.accessCode} />
        </div>
      </Card>

      <div className="flex gap-1 rounded-xl bg-slate-200/60 p-1">
        {(['rutas', 'progreso', 'ajustes'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 rounded-lg py-2 text-sm font-bold capitalize transition ${tab === t ? 'bg-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'rutas' && <PlansTab s={s} />}
      {tab === 'progreso' && <ProgressTab s={s} />}
      {tab === 'ajustes' && <SettingsTab s={s} />}
    </TeacherLayout>
  )
}

function PlansTab({ s }: { s: TStudent }) {
  const qc = useQueryClient()
  const remove = useMutation({
    mutationFn: api.deletePlan,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['student', s.id] }),
  })
  return (
    <div className="space-y-4">
      {s.plans.map((p) => {
        const subj = SUBJECTS[p.subject]
        return (
          <Card key={p.id} className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{subj.icon}</span>
                <div>
                  <p className="text-lg font-extrabold">{subj.label}</p>
                  <p className="text-sm text-slate-500">{p.documentName}{p.goal && ` · Objetivo: ${p.goal}`}</p>
                </div>
                <Badge className={PLAN_STATUS[p.status].color}>{PLAN_STATUS[p.status].label}</Badge>
              </div>
              <div className="flex gap-2">
                <Link to={`/profesor/rutas/${p.id}`} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                  {p.status === 'REVIEW' ? 'Revisar y publicar' : 'Abrir'}
                </Link>
                <Button variant="danger" className="text-sm" disabled={remove.isPending}
                  onClick={() => confirm(`¿Eliminar la ruta de ${subj.label}? Se pierde el progreso de esos juegos.`) && remove.mutate(p.id)}>
                  Eliminar
                </Button>
              </div>
            </div>
            {p.adventure ? <AdventureEditor adventure={p.adventure} games={p.games} /> : p.roadmap && <RoadmapEditor roadmap={p.roadmap} games={p.games} />}
          </Card>
        )
      })}
      {s.plans.length < 2 && (
        <Link to={`/profesor/alumnos/${s.id}/materia`}
          className="grid place-items-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center hover:border-indigo-400 hover:bg-indigo-50/40">
          <span className="text-3xl">＋</span>
          <span className="font-bold">Agregar {s.plans.length ? 'otra materia' : 'una materia'}</span>
          <span className="text-sm text-slate-500">Sube material y se suma a su mismo código.</span>
        </Link>
      )}
    </div>
  )
}

function ProgressTab({ s }: { s: TStudent }) {
  const published = s.plans.filter((p) => (p.adventure || p.roadmap) && p.games.length)
  if (!s.progress.length) {
    return <Card className="p-10 text-center text-slate-500">Todavía no juega. Cuando entre con el código <b>{s.accessCode}</b> verás aquí su avance.</Card>
  }
  const totalMs = s.progress.reduce((a, p) => a + p.timeMs, 0)
  const alerts: string[] = []

  const rows = published.flatMap((plan) =>
    levelsOf(plan).map(({ mi, li, concept }) => {
      const g = plan.games.find((x) => x.moduleIndex === mi && x.lessonIndex === li)
      const tries = s.progress.filter((p) => p.gameId === g?.id)
      const best = tries.length ? Math.max(...tries.map((t) => t.score)) : null
      const mistakes = tries.length ? Math.round(tries.reduce((a, t) => a + t.mistakes, 0) / tries.length) : 0
      if (tries.length && (best! < 50 || mistakes >= 3)) alerts.push(`${concept} (${SUBJECTS[plan.subject].label})`)
      return { key: `${plan.id}-${mi}-${li}`, subject: plan.subject, concept, tries: tries.length, best, mistakes }
    }),
  )
  const done = rows.filter((r) => r.tries).length

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Juegos completados" value={`${done}/${rows.length}`}><ProgressBar value={(done / rows.length) * 100} className="mt-2" /></Stat>
        <Stat label="Puntaje promedio" value={`${Math.round(s.progress.reduce((a, p) => a + p.score, 0) / s.progress.length)}`} />
        <Stat label="Tiempo jugando" value={`${Math.max(1, Math.round(totalMs / 60000))} min`} />
      </div>
      {alerts.length > 0 && (
        <Card className="border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-900">⚠️ Le está costando:</p>
          <p className="text-sm text-amber-800">{alerts.join(' · ')}. Considera reforzarlo en clase o regenerar esa ruta con ese objetivo.</p>
        </Card>
      )}
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="p-3">Lección</th><th className="p-3">Intentos</th><th className="p-3">Mejor puntaje</th><th className="p-3">Errores prom.</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-slate-100">
                <td className="p-3 font-semibold">{SUBJECTS[r.subject].icon} {r.concept}</td>
                <td className="p-3">{r.tries || '—'}</td>
                <td className="p-3">{r.best === null ? '—' : <>{'⭐'.repeat(r.best >= 80 ? 3 : r.best >= 50 ? 2 : 1)} <span className="text-slate-400">{r.best}</span></>}</td>
                <td className={`p-3 ${r.mistakes >= 3 ? 'font-bold text-amber-700' : ''}`}>{r.tries ? r.mistakes : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-3xl font-extrabold">{value}</p>
      {children}
    </Card>
  )
}

function SettingsTab({ s }: { s: TStudent }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [form, setForm] = useState<StudentInput>({ name: s.name, grade: s.grade, avatar: s.avatar, characteristics: s.characteristics, supports: s.supports })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['student', s.id] }); qc.invalidateQueries({ queryKey: ['students'] }) }
  const save = useMutation({ mutationFn: () => api.updateStudent(s.id, form), onSuccess: refresh })
  const regen = useMutation({ mutationFn: () => api.regenerateCode(s.id), onSuccess: refresh })
  const del = useMutation({ mutationFn: () => api.deleteStudent(s.id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); navigate('/profesor') } })

  return (
    <div className="space-y-4">
      <Card className="space-y-6 p-6">
        <StudentForm value={form} onChange={setForm} />
        <p className="text-xs text-slate-500">Los cambios se aplican a las próximas rutas que generes; las rutas actuales no cambian.</p>
        <div className="flex items-center justify-end gap-3">
          {save.isSuccess && <span className="text-sm font-semibold text-emerald-600">✓ Guardado</span>}
          <Button onClick={() => save.mutate()} disabled={save.isPending || !form.name.trim()}>Guardar cambios</Button>
        </div>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <p className="font-bold">Código de acceso</p>
          <p className="text-sm text-slate-500">Si el código se compartió por error, genera uno nuevo. El anterior deja de funcionar.</p>
        </div>
        <Button variant="secondary" disabled={regen.isPending} onClick={() => confirm('¿Generar un código nuevo?') && regen.mutate()}>↻ Nuevo código</Button>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 border-red-200 p-6">
        <div>
          <p className="font-bold text-red-700">Eliminar alumno</p>
          <p className="text-sm text-slate-500">Borra sus rutas, juegos y progreso. No se puede deshacer.</p>
        </div>
        <Button variant="danger" disabled={del.isPending} onClick={() => confirm(`¿Eliminar a ${s.name} y todo su progreso?`) && del.mutate()}>Eliminar</Button>
      </Card>
    </div>
  )
}

/** Niveles de una ruta (formato aventura o el anterior) con el nombre que ve el profesor. */
function levelsOf(plan: TStudent['plans'][number]) {
  if (plan.adventure) {
    return plan.adventure.stages.flatMap((st, mi) =>
      st.levels.map((lv, li) => ({ mi, li, concept: `${st.title} · ${lv.title}` })))
  }
  return (plan.roadmap?.modules ?? []).flatMap((m, mi) => m.lessons.map((l, li) => ({ mi, li, concept: l.concept })))
}
