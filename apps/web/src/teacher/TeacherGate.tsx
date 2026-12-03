import { useEffect, useRef, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, teacherSession } from '../lib/api'

/** Pide el PIN antes de mostrar cualquier pantalla del profesor. */
export default function TeacherGate() {
  const [unlocked, setUnlocked] = useState(() => !!teacherSession.get())
  const qc = useQueryClient()

  useEffect(() => {
    const lock = () => { setUnlocked(false); qc.clear() }
    window.addEventListener('teacher:logout', lock)
    return () => window.removeEventListener('teacher:logout', lock)
  }, [qc])

  return unlocked ? <Outlet /> : <PinScreen onOk={() => setUnlocked(true)} />
}

function PinScreen({ onOk }: { onOk: () => void }) {
  const [digits, setDigits] = useState(['', '', '', ''])
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const login = useMutation({
    mutationFn: (pin: string) => api.teacherLogin(pin),
    onSuccess: (_, pin) => { teacherSession.set(pin); onOk() },
    onError: () => { setDigits(['', '', '', '']); refs.current[0]?.focus() },
  })

  const setAt = (i: number, v: string) => {
    const d = v.replace(/\D/g, '').slice(-1)
    const next = digits.map((x, j) => (j === i ? d : x))
    setDigits(next)
    if (d && i < 3) refs.current[i + 1]?.focus()
    if (next.every(Boolean)) login.mutate(next.join(''))
  }

  return (
    <main className="grid min-h-full place-items-center bg-gradient-to-br from-indigo-50 via-white to-slate-100 p-6">
      <div className="w-full max-w-sm space-y-6 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-600 text-2xl">🔒</span>
        <div>
          <h1 className="text-2xl font-extrabold">Acceso profesor</h1>
          <p className="text-slate-500">Ingresa tu código de 4 dígitos</p>
        </div>
        <div className="flex justify-center gap-3">
          {digits.map((d, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el }} value={d} inputMode="numeric" type="password"
              autoFocus={i === 0} disabled={login.isPending} aria-label={`Dígito ${i + 1}`}
              onChange={(e) => setAt(i, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus() }}
              className={`size-14 rounded-xl border-2 text-center text-2xl font-extrabold outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 ${login.isError ? 'border-red-300' : 'border-slate-300'}`} />
          ))}
        </div>
        {login.error && <p className="text-sm font-semibold text-red-600">{login.error.message}</p>}
        <Link to="/" className="block text-sm text-slate-400 hover:text-slate-600">Volver</Link>
      </div>
    </main>
  )
}
