import { useCallback, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, session } from '../lib/api'
import { GamePlayer } from '../game-runtime/GamePlayer'
import { fallbackGameHtml } from '../game-runtime/templates'

export default function PlayGame() {
  const { gameId = '' } = useParams()
  const s = session.get()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [finished, setFinished] = useState(false)
  const game = useQuery({ queryKey: ['game', gameId], queryFn: () => api.getGame(gameId) })

  const onComplete = useCallback(
    async (e: { score: number; mistakes: number; timeMs: number }) => {
      if (!s) return
      setFinished(true)
      await api.saveProgress({ studentId: s.student.id, gameId, score: e.score, mistakes: e.mistakes, timeMs: e.timeMs })
      await qc.invalidateQueries({ queryKey: ['progress', s.student.id] })
    },
    [s, gameId, qc],
  )

  if (!s) return <Navigate to="/alumno" replace />
  if (!game.data) return <p className="p-6 text-2xl">Preparando el juego… 🎲</p>
  const html = game.data.status === 'READY' && game.data.html ? game.data.html : fallbackGameHtml(game.data.spec)

  return (
    <main className="h-full flex flex-col p-4 gap-4 bg-brand-50">
      <div className="flex justify-between items-center">
        <Link to="/alumno/mapa" className="text-2xl">← Mapa</Link>
        {finished && (
          <button onClick={() => navigate('/alumno/mapa')}
            className="text-2xl font-bold bg-leaf-500 text-white rounded-2xl px-6 py-3 animate-pulse">
            Siguiente ➡️
          </button>
        )}
      </div>
      <div className="flex-1 min-h-0">
        <GamePlayer html={html} onComplete={onComplete} />
      </div>
    </main>
  )
}
