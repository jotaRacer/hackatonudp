import type { Biome } from '@hackaton/shared'

/** Aspecto de cada mundo: fondo, color del camino y decoración. */
export const BIOMES: Record<Biome, { bg: string; path: string; banner: string; deco: string[] }> = {
  pradera: { bg: 'from-lime-200 via-green-200 to-emerald-200', path: '#a16207', banner: 'bg-lime-500', deco: ['🌼', '🌳', '🌷', '🦋', '🌾'] },
  bosque: { bg: 'from-emerald-300 via-green-300 to-teal-300', path: '#713f12', banner: 'bg-emerald-600', deco: ['🌴', '🌿', '🍄', '🐒', '🌳'] },
  playa: { bg: 'from-sky-200 via-cyan-100 to-amber-100', path: '#d97706', banner: 'bg-cyan-500', deco: ['🌴', '🐚', '🦀', '🌊', '⛱️'] },
  montana: { bg: 'from-slate-200 via-stone-200 to-sky-200', path: '#57534e', banner: 'bg-stone-500', deco: ['⛰️', '🌲', '❄️', '🦅', '🪨'] },
  volcan: { bg: 'from-orange-200 via-red-200 to-amber-200', path: '#7c2d12', banner: 'bg-red-500', deco: ['🌋', '🔥', '🪨', '💎', '🌵'] },
  cielo: { bg: 'from-sky-200 via-indigo-100 to-pink-100', path: '#6366f1', banner: 'bg-sky-500', deco: ['☁️', '🌈', '🎈', '⭐', '🕊️'] },
  espacio: { bg: 'from-indigo-300 via-violet-300 to-fuchsia-200', path: '#4c1d95', banner: 'bg-violet-600', deco: ['🪐', '⭐', '🌙', '☄️', '🛸'] },
  castillo: { bg: 'from-violet-200 via-purple-200 to-pink-200', path: '#6b21a8', banner: 'bg-purple-600', deco: ['🏰', '🚩', '👑', '🛡️', '🗝️'] },
}

export const LEVEL_KIND = {
  lesson: { icon: '📖', label: 'Aprende', ring: 'shadow-[0_6px_0_#1d4ed8]', bg: 'bg-sky-400' },
  practice: { icon: '🎮', label: 'Practica', ring: 'shadow-[0_6px_0_#15803d]', bg: 'bg-green-400' },
  boss: { icon: '👑', label: 'Desafío', ring: 'shadow-[0_7px_0_#b91c1c]', bg: 'bg-rose-400' },
} as const

export const starsFor = (score: number) => (score >= 80 ? 3 : score >= 50 ? 2 : 1)
