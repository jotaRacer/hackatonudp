import type { Adventure, GameSpec, ProgressInput, Roadmap, StudentInput, Subject, Support } from '@hackaton/shared'

export type PlanStatus = 'DRAFT' | 'REVIEW' | 'GENERATING' | 'PUBLISHED' | 'FAILED'
export type GameStatus = 'PENDING' | 'READY' | 'FALLBACK' | 'FAILED'

export interface GameSummary { id: string; moduleIndex: number; lessonIndex: number; kind?: 'lesson' | 'practice' | 'boss'; status: GameStatus; error?: string | null }
export interface Progress { id: string; gameId: string; score: number; mistakes: number; timeMs: number; completedAt: string }
export interface Student {
  id: string; name: string; grade: number; avatar: string; characteristics: string; supports: Support[]
  accessCode: string; createdAt: string
}
export interface Plan {
  id: string; studentId: string; subject: Subject; goal: string; documentName: string | null
  roadmap: Roadmap | null; adventure: Adventure | null; status: PlanStatus; games: GameSummary[]
}
export interface StudentCard extends Student {
  plans: { id: string; subject: Subject; status: PlanStatus; totalGames: number; doneGames: number }[]
  totalGames: number; doneGames: number; lastActivity: string | null
}
export interface StudentDetail extends Student { plans: Plan[]; progress: Progress[] }
export interface Game extends GameSummary { spec: GameSpec; html: string | null }
export interface StudentHome {
  student: { id: string; name: string; avatar: string; grade: number; supports: Support[] }
  plans: { id: string; subject: Subject; roadmap: Roadmap | null; adventure: Adventure | null; games: GameSummary[] }[]
  progress: Progress[]
}

/** PIN del profesor guardado en este navegador; se envía en cada llamada de la vista profesor. */
const PIN_KEY = 'aj.pin'
export const teacherSession = {
  get: (): string | null => { try { return localStorage.getItem(PIN_KEY) } catch { return null } },
  set: (pin: string) => { try { localStorage.setItem(PIN_KEY, pin) } catch { /* modo privado */ } },
  clear: () => {
    try { localStorage.removeItem(PIN_KEY) } catch { /* modo privado */ }
    window.dispatchEvent(new Event('teacher:logout'))
  },
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const pin = teacherSession.get()
  const headers: Record<string, string> = init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }
  if (pin) headers['x-teacher-pin'] = pin
  const res = await fetch(`/api${path}`, { ...init, headers })
  if (res.status === 401 && pin && !path.startsWith('/teacher/login')) teacherSession.clear()
  if (!res.ok) {
    const msg = (await res.json().catch(() => null))?.message
    throw new Error(typeof msg === 'string' ? msg : `Error ${res.status}`)
  }
  return res.json()
}
const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) })

export const api = {
  // Profesor
  teacherLogin: (pin: string) => request<{ ok: true }>('/teacher/login', json('POST', { pin })),
  listStudents: () => request<StudentCard[]>('/students'),
  getStudent: (id: string) => request<StudentDetail>(`/students/${id}`),
  createStudent: (body: StudentInput) => request<Student>('/students', json('POST', body)),
  updateStudent: (id: string, body: Partial<StudentInput>) => request<Student>(`/students/${id}`, json('PATCH', body)),
  regenerateCode: (id: string) => request<Student>(`/students/${id}/regenerate-code`, json('POST')),
  deleteStudent: (id: string) => request<Student>(`/students/${id}`, json('DELETE')),

  createPlan: (studentId: string, subject: Subject, goal: string, file: File) => {
    const form = new FormData()
    form.append('subject', subject)
    form.append('goal', goal)
    form.append('file', file)
    return request<Plan>(`/students/${studentId}/plans`, { method: 'POST', body: form })
  },
  getPlan: (id: string) => request<Plan & { student: Student }>(`/plans/${id}`),
  updateAdventure: (id: string, adventure: Adventure) => request<Plan>(`/plans/${id}/adventure`, json('PUT', adventure)),
  regeneratePlan: (id: string) => request<Plan>(`/plans/${id}/regenerate`, json('POST')),
  publishPlan: (id: string) => request<Plan>(`/plans/${id}/publish`, json('POST')),
  deletePlan: (id: string) => request<{ id: string }>(`/plans/${id}`, json('DELETE')),

  // Biblioteca de juegos de ejemplo (archivos HTML servidos por el backend)
  gameLibrary: () => request<{ slug: string }[]>('/game-library'),
  libraryGame: (slug: string) => request<{ slug: string; html: string }>(`/game-library/${slug}`),

  // Demo: crea o reinicia el alumno de demostración (código DINO23)
  demoReset: () => request<{ accessCode: string }>('/demo/reset', json('POST')),

  // Alumno
  access: (code: string) => request<StudentHome>(`/access/${encodeURIComponent(code)}`),
  getGame: (code: string, gameId: string) => request<Game>(`/access/${encodeURIComponent(code)}/games/${gameId}`),
  saveProgress: (body: ProgressInput) => request<Progress>('/access/progress', json('POST', body)),
}

/** Código del alumno guardado en el navegador: comodidad local, la verdad está en la BD. */
const KEY = 'aj.code'
export const DEMO_CODE = 'DINO23'

export const studentSession = {
  get: (): string | null => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (code: string) => { try { localStorage.setItem(KEY, code) } catch { /* modo privado */ } },
  clear: () => { try { localStorage.removeItem(KEY) } catch { /* modo privado */ } },
}
