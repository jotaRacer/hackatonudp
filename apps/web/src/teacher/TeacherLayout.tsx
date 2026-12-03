import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { teacherSession } from '../lib/api'

export function TeacherLayout({ children, title, back, actions }: { children: ReactNode; title?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode }) {
  return (
    <div className="min-h-full bg-slate-50 print:bg-white">
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/profesor" className="flex items-center gap-2 font-extrabold text-slate-900">
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-lg">🚀</span>
            Aprende Jugando
            <span className="ml-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">Profesor</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-semibold text-slate-500">
            <Link to="/profesor/laboratorio" className="hover:text-slate-800">🧪 Laboratorio</Link>
            <Link to="/" className="hover:text-slate-800">Inicio</Link>
            <button onClick={() => teacherSession.clear()} className="hover:text-slate-800">🔒 Cerrar sesión</button>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 print:p-0">
        {(title || back) && (
          <header className="space-y-2 print:hidden">
            {back && <Link to={back.to} className="text-sm font-semibold text-indigo-600 hover:underline">← {back.label}</Link>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {title && <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{title}</h1>}
              {actions}
            </div>
          </header>
        )}
        {children}
      </main>
    </div>
  )
}
