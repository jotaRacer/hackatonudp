import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import type { Subject } from '@hackaton/shared'
import { api } from '../lib/api'
import { StatusBadge } from './StatusBadge'

export default function TeacherHome() {
  const navigate = useNavigate()
  const courses = useQuery({ queryKey: ['courses'], queryFn: api.listCourses })
  const [form, setForm] = useState({ title: '', teacherName: '', subject: 'MATEMATICAS' as Subject })
  const create = useMutation({
    mutationFn: api.createCourse,
    onSuccess: (course) => navigate(`/profesor/curso/${course.id}`),
  })

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-8">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Panel del profesor</h1>
        <Link to="/" className="text-brand-600">Cambiar rol</Link>
      </header>

      <form
        className="bg-white rounded-2xl shadow p-6 grid gap-4 sm:grid-cols-4"
        onSubmit={(e) => { e.preventDefault(); create.mutate(form) }}
      >
        <input required placeholder="Unidad (ej: Sumas hasta 100)" className="border rounded-lg px-3 py-2 sm:col-span-2"
          value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input required placeholder="Tu nombre" className="border rounded-lg px-3 py-2"
          value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} />
        <select className="border rounded-lg px-3 py-2" value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value as Subject })}>
          <option value="MATEMATICAS">Matemáticas</option>
          <option value="LENGUAJE">Lenguaje</option>
        </select>
        <button disabled={create.isPending} className="sm:col-span-4 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-lg py-2 disabled:opacity-50">
          {create.isPending ? 'Creando…' : 'Crear curso'}
        </button>
        {create.error && <p className="text-red-600 sm:col-span-4">{create.error.message}</p>}
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Mis cursos</h2>
        {courses.isLoading && <p>Cargando…</p>}
        {courses.data?.length === 0 && <p className="text-slate-500">Aún no hay cursos.</p>}
        {courses.data?.map((c) => (
          <Link key={c.id} to={`/profesor/curso/${c.id}`}
            className="flex items-center justify-between bg-white rounded-xl shadow-sm p-4 hover:shadow">
            <div>
              <p className="font-bold">{c.title}</p>
              <p className="text-sm text-slate-500">{c.subject === 'MATEMATICAS' ? 'Matemáticas' : 'Lenguaje'} · código {c.joinCode}</p>
            </div>
            <StatusBadge status={c.status} />
          </Link>
        ))}
      </section>
    </main>
  )
}
