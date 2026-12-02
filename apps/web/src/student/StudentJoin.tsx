import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { api, session } from '../lib/api'

export default function StudentJoin() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const join = useMutation({
    mutationFn: async () => {
      const course = await api.join(code.trim())
      const student = await api.createStudent({ name: name.trim(), courseId: course.id })
      session.set({ student, joinCode: code.trim().toUpperCase() })
    },
    onSuccess: () => navigate('/alumno/mapa'),
  })

  return (
    <main className="min-h-full grid place-items-center p-6 bg-brand-50">
      <form className="bg-white rounded-3xl shadow-lg p-8 w-full max-w-md space-y-5 text-center"
        onSubmit={(e) => { e.preventDefault(); join.mutate() }}>
        <h1 className="text-3xl font-extrabold">¡Hola! 👋</h1>
        <input required placeholder="¿Cómo te llamas?" value={name} onChange={(e) => setName(e.target.value)}
          className="w-full text-2xl text-center border-2 rounded-2xl px-4 py-3" />
        <input required placeholder="CÓDIGO" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6}
          className="w-full text-3xl text-center tracking-[.4em] uppercase border-2 rounded-2xl px-4 py-3" />
        <button disabled={join.isPending} className="w-full text-2xl font-bold bg-brand-500 text-white rounded-2xl py-4 disabled:opacity-50">
          {join.isPending ? '…' : '¡Entrar! 🚀'}
        </button>
        {join.error && <p className="text-red-600 text-lg">Ese código no funciona. Pídele ayuda a tu profe.</p>}
        <Link to="/" className="block text-slate-400 text-sm">Volver</Link>
      </form>
    </main>
  )
}
