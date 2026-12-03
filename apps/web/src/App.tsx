import { Link, Navigate, Route, Routes } from 'react-router-dom'
import TeacherGate from './teacher/TeacherGate'
import Dashboard from './teacher/Dashboard'
import NewStudentWizard from './teacher/NewStudentWizard'
import PlanFlow from './teacher/PlanFlow'
import StudentDetail from './teacher/StudentDetail'
import GameLab from './teacher/GameLab'
import StudentLogin from './student/StudentLogin'
import StudentHome from './student/StudentHome'
import PlayGame from './student/PlayGame'
import AdventureDemo from './student/AdventureDemo'

function RolePicker() {
  return (
    <main className="grid min-h-full place-items-center bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-6">
      <div className="space-y-10 text-center">
        <div className="space-y-3">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-indigo-600 text-3xl shadow-lg shadow-indigo-200">🚀</span>
          <h1 className="text-4xl font-extrabold text-slate-900">Aprende Jugando</h1>
          <p className="text-lg text-slate-500">Rutas de aprendizaje con juegos, hechas a la medida de cada niño.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link to="/profesor" className="group rounded-3xl border border-slate-200 bg-white p-8 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <span className="text-4xl">👩‍🏫</span>
            <p className="mt-3 text-xl font-extrabold">Soy profesor</p>
            <p className="text-sm text-slate-500">Crea alumnos, sube material y entrega códigos.</p>
          </Link>
          <Link to="/alumno" className="group rounded-3xl bg-emerald-500 p-8 text-left text-white shadow-lg shadow-emerald-200 transition hover:-translate-y-1">
            <span className="text-4xl">🎮</span>
            <p className="mt-3 text-xl font-extrabold">Soy alumno</p>
            <p className="text-sm text-emerald-50">Entra con tu código secreto y juega.</p>
          </Link>
        </div>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RolePicker />} />
      <Route element={<TeacherGate />}>
        <Route path="/profesor" element={<Dashboard />} />
        <Route path="/profesor/alumnos/nuevo" element={<NewStudentWizard />} />
        <Route path="/profesor/alumnos/:id" element={<StudentDetail />} />
        <Route path="/profesor/alumnos/:id/materia" element={<NewStudentWizard />} />
        <Route path="/profesor/rutas/:planId" element={<PlanFlow />} />
        <Route path="/profesor/laboratorio" element={<GameLab />} />
      </Route>
      <Route path="/alumno" element={<StudentLogin />} />
      <Route path="/alumno/mapa" element={<StudentHome />} />
      <Route path="/alumno/juego/:gameId" element={<PlayGame />} />
      <Route path="/alumno/demo" element={<AdventureDemo />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
