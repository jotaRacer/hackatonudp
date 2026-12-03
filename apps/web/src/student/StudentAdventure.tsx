import { useCallback, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Adventure } from '@hackaton/shared'
import { api, type GameSummary, type Progress } from '../lib/api'
import { AdventureView, type LevelResult } from './adventure/AdventureView'
import { starsFor } from './adventure/biomes'
import { levelKey, type Stars } from './adventure/progress'

/**
 * Conecta la aventura con el backend:
 * - estrellas = mejor puntaje guardado por nivel (Progress)
 * - el HTML de cada juego se pide a /access/:code/games/:id cuando el niño entra al nivel
 * - al terminar un nivel se guarda el progreso
 */
export function StudentAdventure({ code, adventure, games, progress, student, headerRight, topSlot }: {
  code: string
  adventure: Adventure
  games: GameSummary[]
  progress: Progress[]
  student: { name: string; avatar: string }
  headerRight?: React.ReactNode
  topSlot?: React.ReactNode
}) {
  const qc = useQueryClient()
  const gameAt = useCallback((s: number, l: number) => games.find((g) => g.moduleIndex === s && g.lessonIndex === l), [games])

  const stars = useMemo<Stars>(() => {
    const out: Stars = {}
    for (const g of games) {
      const best = Math.max(-1, ...progress.filter((p) => p.gameId === g.id).map((p) => p.score))
      if (best >= 0) out[levelKey(g.moduleIndex, g.lessonIndex)] = starsFor(best)
    }
    return out
  }, [games, progress])

  const loadGame = useCallback(async (s: number, l: number) => {
    const g = gameAt(s, l)
    if (!g || g.status !== 'READY') return null // sin juego generado → plantilla
    const game = await qc.fetchQuery({ queryKey: ['game', code, g.id], queryFn: () => api.getGame(code, g.id), staleTime: Infinity })
    return game.html
  }, [code, gameAt, qc])

  const onLevelComplete = useCallback(async (s: number, l: number, r: LevelResult) => {
    const g = gameAt(s, l)
    if (!g) return
    await api.saveProgress({ accessCode: code, gameId: g.id, score: r.score, mistakes: r.mistakes, timeMs: r.timeMs })
    await qc.invalidateQueries({ queryKey: ['home', code] })
  }, [code, gameAt, qc])

  return (
    <AdventureView adventure={adventure} stars={stars} student={student} onLevelComplete={onLevelComplete}
      loadGame={loadGame} headerRight={headerRight} topSlot={topSlot} />
  )
}
