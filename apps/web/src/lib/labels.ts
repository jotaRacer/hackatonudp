import type { GameType, Subject } from '@hackaton/shared'
import type { GameStatus, PlanStatus } from './api'

export const SUBJECTS: Record<Subject, { label: string; icon: string; color: string }> = {
  MATEMATICAS: { label: 'Matemáticas', icon: '🔢', color: 'bg-sky-100 text-sky-800' },
  LENGUAJE: { label: 'Lenguaje', icon: '📖', color: 'bg-rose-100 text-rose-800' },
}

export const PLAN_STATUS: Record<PlanStatus, { label: string; color: string }> = {
  DRAFT: { label: 'Borrador', color: 'bg-slate-100 text-slate-600' },
  REVIEW: { label: 'Por revisar', color: 'bg-amber-100 text-amber-800' },
  GENERATING: { label: 'Creando juegos', color: 'bg-violet-100 text-violet-800' },
  PUBLISHED: { label: 'Lista', color: 'bg-emerald-100 text-emerald-800' },
  FAILED: { label: 'Error', color: 'bg-red-100 text-red-700' },
}

export const GAME_TYPES: Record<GameType, { label: string; icon: string }> = {
  quiz: { label: 'Preguntas', icon: '❓' },
  memory: { label: 'Memoria', icon: '🃏' },
  'drag-drop': { label: 'Arrastrar', icon: '✋' },
  order: { label: 'Ordenar', icon: '🔀' },
  runner: { label: 'Carrera', icon: '🏃' },
}

export const GAME_STATUS: Record<GameStatus, string> = {
  PENDING: '⏳', READY: '✨', FALLBACK: '🧩', FAILED: '⚠️',
}

export const AVATARS = ['🦊', '🦖', '🚀', '🐱', '🐶', '🦄', '🐼', '🐸', '🦁', '🐙', '⚽', '🌈']
