import type { Adventure } from '@hackaton/shared'

/** Progreso: estrellas (1-3) por nivel, con clave "etapa-nivel". */
export type Stars = Record<string, number>
export const levelKey = (s: number, l: number) => `${s}-${l}`

/** Lista plana de niveles en orden de juego. */
export function flatLevels(a: Adventure) {
  return a.stages.flatMap((st, s) => st.levels.map((lv, l) => ({ s, l, level: lv, stage: st, key: levelKey(s, l) })))
}

/** Nivel actual: el primero sin completar (desbloqueo lineal). null = aventura terminada. */
export function currentLevel(a: Adventure, stars: Stars) {
  return flatLevels(a).find((x) => !stars[x.key]) ?? null
}

export function isUnlocked(a: Adventure, stars: Stars, s: number, l: number) {
  const cur = currentLevel(a, stars)
  if (!cur) return true
  return s < cur.s || (s === cur.s && l <= cur.l)
}

export function stageDone(a: Adventure, stars: Stars, s: number) {
  return a.stages[s].levels.every((_, l) => stars[levelKey(s, l)])
}
