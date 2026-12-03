import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import { api, DEMO_CODE, studentSession } from '../lib/api'

/**
 * /alumno/demo: entra como el alumno de demostración (código DINO23).
 * Es un alumno REAL de la base de datos: su aventura y sus juegos HTML vienen del backend,
 * por el mismo camino que usarán los generados por el LLM. Si aún no existe, se crea.
 */
export default function AdventureDemo() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const qc = useQueryClient()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return // StrictMode monta dos veces en desarrollo
    started.current = true
    const load = () => api.access(DEMO_CODE).then((home) => { qc.setQueryData(['home', DEMO_CODE], home); return home })
    load()
      .then((home) => (home.plans.some((p) => p.adventure) ? null : api.demoReset().then(load)))
      .catch(() => api.demoReset().then(load))
      .then(() => { studentSession.set(DEMO_CODE); setReady(true) })
      .catch((e: Error) => setError(e.message))
  }, [qc])

  if (error) return <p className="p-8 text-xl text-rose-600">No se pudo preparar el demo: {error}</p>
  if (!ready) return <p className="p-8 text-2xl">Preparando la aventura… 🗺️</p>
  return <Navigate to="/alumno/mapa" replace />
}
