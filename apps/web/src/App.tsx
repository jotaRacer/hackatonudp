import { Link, Route, Routes } from 'react-router-dom'
import TeacherHome from './teacher/TeacherHome'
import CourseDetail from './teacher/CourseDetail'
import StudentJoin from './student/StudentJoin'
import AdventureMap from './student/AdventureMap'
import PlayGame from './student/PlayGame'

function RolePicker() {
  return (
    <main className="min-h-full grid place-items-center p-6">
      <div className="text-center space-y-8">
        <h1 className="text-4xl font-extrabold">Aprende Jugando 🚀</h1>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/profesor" className="rounded-2xl bg-white shadow p-8 text-2xl font-bold hover:shadow-lg">
            👩‍🏫 Soy profesor
          </Link>
          <Link to="/alumno" className="rounded-2xl bg-brand-500 text-white shadow p-8 text-2xl font-bold hover:bg-brand-600">
            🎮 Soy alumno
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
      <Route path="/profesor" element={<TeacherHome />} />
      <Route path="/profesor/curso/:id" element={<CourseDetail />} />
      <Route path="/alumno" element={<StudentJoin />} />
      <Route path="/alumno/mapa" element={<AdventureMap />} />
      <Route path="/alumno/juego/:gameId" element={<PlayGame />} />
    </Routes>
  )
}
