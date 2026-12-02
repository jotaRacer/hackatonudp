import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { StatusBadge } from './StatusBadge'

export default function CourseDetail() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const course = useQuery({
    queryKey: ['course', id],
    queryFn: () => api.getCourse(id),
    refetchInterval: (q) => (q.state.data?.status === 'GENERATING' ? 3000 : false),
  })
  const progress = useQuery({
    queryKey: ['course-progress', id],
    queryFn: () => api.courseProgress(id),
    enabled: course.data?.status === 'PUBLISHED',
  })
  const onDone = (data: unknown) => qc.setQueryData(['course', id], data)
  const upload = useMutation({ mutationFn: (file: File) => api.uploadDocument(id, file), onSuccess: onDone })
  const publish = useMutation({ mutationFn: () => api.publish(id), onSuccess: onDone })

  if (course.isLoading) return <p className="p-6">Cargando…</p>
  if (!course.data) return <p className="p-6">Curso no encontrado</p>
  const c = course.data
  const gameAt = (mi: number, li: number) => c.games.find((g) => g.moduleIndex === mi && g.lessonIndex === li)
  const readyCount = c.games.filter((g) => g.status !== 'PENDING').length

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
      <Link to="/profesor" className="text-brand-600">← Mis cursos</Link>
      <header className="flex flex-wrap items-center gap-3 justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">{c.title}</h1>
          <p className="text-slate-500">Código para los alumnos: <b className="text-2xl tracking-widest text-slate-800">{c.joinCode}</b></p>
        </div>
        <StatusBadge status={c.status} />
      </header>

      {/* 1. Subir material */}
      <section className="bg-white rounded-2xl shadow p-6 space-y-3">
        <h2 className="text-xl font-bold">1. Material de la clase</h2>
        <p className="text-slate-500 text-sm">PDF, DOCX o TXT. La IA lo convierte en una ruta de módulos y juegos.</p>
        <input type="file" accept=".pdf,.docx,.txt,.md" disabled={upload.isPending}
          onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
        {c.documentName && <p className="text-sm">Archivo actual: <b>{c.documentName}</b></p>}
        {upload.isPending && <p className="text-brand-600 font-semibold">Analizando el material y creando la ruta… (puede tardar un minuto)</p>}
        {upload.error && <p className="text-red-600">{upload.error.message}</p>}
      </section>

      {/* 2. Revisar roadmap */}
      {c.roadmap && (
        <section className="bg-white rounded-2xl shadow p-6 space-y-4">
          <h2 className="text-xl font-bold">2. Ruta de aprendizaje</h2>
          <p className="text-slate-600">{c.roadmap.summary}</p>
          {c.roadmap.modules.map((m, mi) => (
            <div key={mi} className="border rounded-xl p-4 space-y-2">
              <h3 className="font-bold">Módulo {mi + 1}: {m.title}</h3>
              <p className="text-sm text-slate-500">{m.objective}</p>
              <ul className="space-y-1">
                {m.lessons.map((l, li) => {
                  const g = gameAt(mi, li)
                  return (
                    <li key={li} className="flex justify-between gap-2 text-sm">
                      <span>🎯 <b>{l.concept}</b> — {l.game.title} <span className="text-slate-400">({l.game.type})</span></span>
                      {g && <span className="text-slate-500">{g.status === 'READY' ? '✅' : g.status === 'FALLBACK' ? '🧩 plantilla' : g.status === 'PENDING' ? '⏳' : '❌'}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}

          {/* 3. Publicar */}
          <button
            disabled={publish.isPending || c.status === 'GENERATING'}
            onClick={() => publish.mutate()}
            className="w-full bg-leaf-500 hover:brightness-95 text-white font-bold rounded-lg py-3 disabled:opacity-50">
            {c.status === 'GENERATING'
              ? `Generando juegos… ${readyCount}/${c.games.length}`
              : c.status === 'PUBLISHED' ? 'Regenerar juegos' : '3. Publicar y generar juegos'}
          </button>
          {publish.error && <p className="text-red-600">{publish.error.message}</p>}
        </section>
      )}

      {/* Avance de alumnos */}
      {c.status === 'PUBLISHED' && (
        <section className="bg-white rounded-2xl shadow p-6 space-y-2">
          <h2 className="text-xl font-bold">Avance de los alumnos</h2>
          {progress.data?.length === 0 && <p className="text-slate-500">Todavía no se une nadie. Comparte el código {c.joinCode}.</p>}
          {progress.data?.map((s) => (
            <div key={s.id} className="flex justify-between text-sm border-b py-2">
              <span className="font-semibold">{s.name}</span>
              <span>{new Set(s.progress.map((p) => p.gameId)).size}/{c.games.length} juegos · ⭐ {s.progress.length ? Math.round(s.progress.reduce((a, p) => a + p.score, 0) / s.progress.length) : 0}</span>
            </div>
          ))}
        </section>
      )}
    </main>
  )
}
