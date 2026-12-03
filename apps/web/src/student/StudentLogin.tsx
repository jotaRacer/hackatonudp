import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { api, DEMO_CODE, studentSession } from '../lib/api'

export default function StudentLogin() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [code, setCode] = useState(params.get('codigo') ?? '')
  const enter = useMutation({
    mutationFn: (c: string) => api.access(c),
    onSuccess: (_, c) => { studentSession.set(c.toUpperCase()); navigate('/alumno/mapa', { replace: true }) },
  })

  useEffect(() => {
    // La sesión del demo no se recuerda: así el login siempre deja escribir un código real.
    if (studentSession.get() === DEMO_CODE) studentSession.clear()
    const c = params.get('codigo') ?? studentSession.get()
    if (c) enter.mutate(c) // "Ver como alumno" o sesión guardada de un alumno real
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="grid min-h-full place-items-center bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 p-6">
      <form onSubmit={(e) => { e.preventDefault(); enter.mutate(code) }}
        className="w-full max-w-md space-y-6 rounded-[2rem] bg-white p-8 text-center shadow-xl shadow-sky-200">
        <div className="text-6xl">🗝️</div>
        <h1 className="text-3xl font-extrabold">¡Hola!</h1>
        <p className="text-xl text-slate-600">Escribe tu código secreto</p>
        <input autoFocus value={code} maxLength={6} aria-label="Código"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          className="w-full rounded-2xl border-4 border-sky-200 py-4 text-center font-mono text-4xl font-extrabold tracking-[.4em] uppercase outline-none focus:border-sky-400" />
        <button disabled={code.length < 6 || enter.isPending}
          className="w-full rounded-2xl bg-emerald-500 py-4 text-2xl font-extrabold text-white shadow-[0_6px_0_#059669] transition active:translate-y-1 active:shadow-none disabled:opacity-40">
          {enter.isPending ? '…' : '¡Entrar! 🚀'}
        </button>
        {enter.error && <p className="text-lg font-semibold text-rose-600">Ese código no funciona. Pídele ayuda a tu profe 💛</p>}
        <Link to="/" className="block text-sm text-slate-400">Volver</Link>
      </form>
    </main>
  )
}
