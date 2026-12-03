import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Adventure } from '@hackaton/shared'
import { api, type Plan } from '../lib/api'
import { SUBJECTS } from '../lib/labels'
import { AccessCode, Badge, Button, Card, ProgressBar, Spinner } from '../ui'
import { TeacherLayout } from './TeacherLayout'
import { Stepper } from './Stepper'
import { AdventureEditor } from './AdventureEditor'

/** Pasos 3 (revisar ruta) y 4 (generar juegos + código) de una ruta. */
export default function PlanFlow() {
  const { planId = '' } = useParams()
  const qc = useQueryClient()
  const plan = useQuery({
    queryKey: ['plan', planId],
    queryFn: () => api.getPlan(planId),
    refetchInterval: (q) => (q.state.data?.status === 'GENERATING' ? 2500 : false),
  })
  const [draft, setDraft] = useState<Adventure | null>(null)
  useEffect(() => { setDraft(null) }, [planId])

  const onPlan = (p: Plan) => {
    qc.setQueryData(['plan', planId], (old: typeof plan.data) => (old ? { ...old, ...p } : old))
    qc.invalidateQueries({ queryKey: ['students'] })
  }
  const regenerate = useMutation({ mutationFn: () => api.regeneratePlan(planId), onSuccess: (p) => { setDraft(null); onPlan(p) } })
  const publish = useMutation({
    mutationFn: async () => {
      if (draft) await api.updateAdventure(planId, draft)
      return api.publishPlan(planId)
    },
    onSuccess: (p) => { setDraft(null); onPlan(p) },
  })

  if (plan.isLoading) return <TeacherLayout><p className="text-slate-500">Cargando…</p></TeacherLayout>
  if (!plan.data?.adventure) return <TeacherLayout><p>Ruta no encontrada.</p></TeacherLayout>
  const p = plan.data
  const adventure = draft ?? p.adventure!
  const subject = SUBJECTS[p.subject]
  const reviewing = p.status === 'REVIEW' || p.status === 'DRAFT' || p.status === 'FAILED'

  return (
    <TeacherLayout
      back={{ to: `/profesor/alumnos/${p.studentId}`, label: p.student.name }}
      title={<span className="flex items-center gap-3">{p.student.avatar} Ruta de {p.student.name} <Badge className={subject.color}>{subject.icon} {subject.label}</Badge></span>}
    >
      <Stepper current={reviewing ? 3 : 4} />

      {reviewing ? (
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-2xl">
              <h2 className="text-xl font-extrabold">Revisa la aventura antes de crear los juegos</h2>
              <p className="text-slate-500">La IA la armó con el material y lo que contaste de {p.student.name}. Abre cada nivel para ver su contenido.</p>
              <p className="mt-1 text-sm text-slate-400">Puedes renombrar niveles o quitar juegos de práctica.</p>
            </div>
            <Button variant="secondary" onClick={() => regenerate.mutate()} disabled={regenerate.isPending || publish.isPending}>
              {regenerate.isPending ? <Spinner /> : '↻'} Generar otra propuesta
            </Button>
          </div>
          <AdventureEditor adventure={adventure} onChange={setDraft} />
          {(publish.error || regenerate.error) && (
            <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{(publish.error ?? regenerate.error)!.message}</p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-6">
            {draft && <span className="text-sm font-semibold text-amber-600">Cambios sin guardar: se guardan al aprobar</span>}
            <Button onClick={() => publish.mutate()} disabled={publish.isPending || regenerate.isPending}>
              {publish.isPending ? <Spinner /> : '🎮'} Aprobar y crear juegos
            </Button>
          </div>
        </Card>
      ) : (
        <Delivery plan={p} />
      )}
    </TeacherLayout>
  )
}

function Delivery({ plan }: { plan: Plan & { student: { id: string; name: string; avatar: string; accessCode: string } } }) {
  const gameRows = plan.games.filter((g) => g.kind !== 'lesson')
  const total = gameRows.length
  const ready = gameRows.filter((g) => g.status !== 'PENDING').length
  const generating = plan.status === 'GENERATING'
  const [copied, setCopied] = useState(false)
  const code = plan.student.accessCode

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="space-y-6 p-6 text-center sm:p-8 lg:col-span-3 print:col-span-5 print:border-2 print:border-dashed print:shadow-none">
        {generating ? (
          <>
            <Spinner className="mx-auto size-10 text-indigo-600" />
            <div>
              <h2 className="text-xl font-extrabold">Creando los juegos de {plan.student.name}…</h2>
              <p className="text-slate-500">Cada juego se diseña con sus intereses y apoyos.</p>
            </div>
            <div className="mx-auto max-w-sm space-y-2">
              <ProgressBar value={total ? (ready / total) * 100 : 0} className="h-3" />
              <p className="text-sm font-bold text-slate-600">{ready} de {total} juegos</p>
            </div>
          </>
        ) : (
          <>
            <span className="text-6xl">{plan.student.avatar}</span>
            <div>
              <h2 className="text-2xl font-extrabold">¡La ruta de {plan.student.name} está lista! 🎉</h2>
              <p className="text-slate-500">Entrégale este código para que entre a jugar.</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Código de acceso</p>
              <AccessCode code={code} size="lg" />
            </div>
            <p className="hidden text-sm text-slate-600 print:block">Entra en <b>{location.origin}/alumno</b> y escribe tu código.</p>
            <div className="flex flex-wrap justify-center gap-2 print:hidden">
              <Button variant="secondary" onClick={() => { navigator.clipboard?.writeText(code); setCopied(true) }}>
                {copied ? '✓ Copiado' : '📋 Copiar código'}
              </Button>
              <Button variant="secondary" onClick={() => window.print()}>🖨️ Imprimir tarjeta</Button>
              <a href={`/alumno?codigo=${code}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">
                👀 Ver como alumno
              </a>
            </div>
          </>
        )}
      </Card>
      <Card className="space-y-4 p-6 lg:col-span-2 print:hidden">
        <h3 className="font-extrabold">Juegos</h3>
        {plan.adventure && <AdventureEditor adventure={plan.adventure} games={plan.games} />}
        <p className="text-xs text-slate-400">✨ generado con IA · 🧩 plantilla · ⏳ en cola</p>
        {!generating && <Link to={`/profesor/alumnos/${plan.studentId}`} className="block text-center text-sm font-bold text-indigo-600 hover:underline">Ir a la ficha del alumno →</Link>}
      </Card>
    </div>
  )
}
