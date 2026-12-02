import { useCallback, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, studentSession } from '../lib/api'
import { GamePlayer } from '../game-runtime/GamePlayer'
import { fallbackGameHtml } from '../game-runtime/templates'

export default function PlayGame() {
  const { gameId = '' } = useParams()
  const code = studentSession.get()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [finished, setFinished] = useState(false)
  const game = useQuery({ queryKey: ['game', code, gameId], queryFn: () => api.getGame(code!, gameId), enabled: !!code })

  const onComplete = useCallback(
    async (e: { score: number; mistakes: number; timeMs: number }) => {
      if (!code) return
      setFinished(true)
      await api.saveProgress({ accessCode: code, gameId, score: e.score, mistakes: e.mistakes, timeMs: e.timeMs })
      await qc.invalidateQueries({ queryKey: ['home', code] })
    },
    [code, gameId, qc],
  )

  if (!code) return <Navigate to="/alumno" replace />
  if (game.error) return <Navigate to="/alumno/mapa" replace />
  if (!game.data) return <p className="p-8 text-2xl">Preparando el juego… 🎲</p>
  const html = game.data.status === 'READY' && game.data.html ? game.data.html : fallbackGameHtml(game.data.spec)

  return (
    <main className="flex h-full flex-col gap-3 bg-sky-100 p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <Link to="/alumno/mapa" className="rounded-2xl bg-white px-4 py-2 text-xl font-bold shadow">← Mapa</Link>
        {finished && (
          <button onClick={() => navigate('/alumno/mapa')}
            className="animate-pulse rounded-2xl bg-emerald-500 px-6 py-3 text-2xl font-extrabold text-white shadow-[0_6px_0_#059669]">
            ¡Siguiente! ➡️
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <GamePlayer html={html} onComplete={onComplete} />
      </div>
    </main>
  )
}
